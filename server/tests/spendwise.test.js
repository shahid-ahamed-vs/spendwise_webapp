import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../app.js';

const TEST_MONGO_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/spendwise_integration_test';

let server;
let baseUrl;

async function apiFetch(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const extractedCookie = setCookie.length > 0 ? setCookie[0].split(';')[0] : cookie;
  const contentType = res.headers.get('content-type') || '';

  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = Buffer.from(await res.arrayBuffer());
  }

  return { status: res.status, data, cookie: extractedCookie, headers: res.headers };
}

test.before(async () => {
  await mongoose.connect(TEST_MONGO_URI);
  await mongoose.connection.db.dropDatabase();

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

test('SpendWise Full-Stack API & MongoDB Integration Suite', async (t) => {
  let cookieA = '';
  let cookieB = '';
  let userAId = '';
  let groceriesCatId = '';
  let snacksCatId = '';
  let salaryTxId = '';
  let groceryTxId = '';
  let vehicleId = '';
  let partialFuelId = '';
  let familyId = '';
  let inviteCode = '';

  await t.test('1. Unauthenticated requests are rejected with 401', async () => {
    const res = await apiFetch('/api/dashboard');
    assert.equal(res.status, 401);
  });

  await t.test('2. Register User A & verify passwordHash is never exposed + default categories seeded', async () => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Sharma',
        email: 'aarav@spendwise.test',
        password: 'password123',
        confirmPassword: 'password123',
        currency: 'INR',
        country: 'India',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
    assert.equal(res.data.user.passwordHash, undefined);
    assert.ok(res.cookie.includes('spendwise_token='));
    cookieA = res.cookie;
    userAId = res.data.user.id;

    const catsRes = await apiFetch('/api/categories', { cookie: cookieA });
    assert.equal(catsRes.status, 200);
    assert.ok(catsRes.data.categories.length >= 30);

    const groceries = catsRes.data.categories.find((c) => c.name === 'Groceries');
    const snacks = catsRes.data.categories.find((c) => c.name === 'Snacks');
    assert.ok(groceries && snacks);
    groceriesCatId = groceries._id;
    snacksCatId = snacks._id;
  });

  await t.test('3. Register User B and verify strict data isolation', async () => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Priya Nair',
        email: 'priya@spendwise.test',
        password: 'password123',
        confirmPassword: 'password123',
        currency: 'INR',
        country: 'India',
      },
    });
    assert.equal(res.status, 201);
    cookieB = res.cookie;
  });

  await t.test('4. Income & Expense CRUD + immediate Dashboard calculation (minor units)', async () => {
    const todayIso = new Date().toISOString().slice(0, 10);

    const inc = await apiFetch('/api/income', {
      method: 'POST',
      cookie: cookieA,
      body: {
        title: 'Monthly Salary',
        amount: 50000,
        incomeSource: 'Salary',
        date: todayIso,
        paymentMethod: 'Bank Transfer',
      },
    });
    assert.equal(inc.status, 201);
    assert.equal(inc.data.transaction.amountMinor, 5000000);
    salaryTxId = inc.data.transaction._id;

    const exp = await apiFetch('/api/expenses', {
      method: 'POST',
      cookie: cookieA,
      body: {
        title: 'Supermarket Groceries',
        amount: 2500.5,
        categoryId: groceriesCatId,
        date: todayIso,
        paymentMethod: 'UPI',
      },
    });
    assert.equal(exp.status, 201);
    assert.equal(exp.data.transaction.amountMinor, 250050);
    groceryTxId = exp.data.transaction._id;

    // Dashboard reflects exact values
    const dashA = await apiFetch('/api/dashboard?period=this_month', { cookie: cookieA });
    assert.equal(dashA.status, 200);
    assert.equal(dashA.data.cards.totalIncomeMinor, 5000000);
    assert.equal(dashA.data.cards.totalExpensesMinor, 250050);
    assert.equal(dashA.data.cards.remainingBalanceMinor, 4749950);

    // User B sees 0 and cannot delete User A's transaction
    const dashB = await apiFetch('/api/dashboard?period=this_month', { cookie: cookieB });
    assert.equal(dashB.data.cards.totalIncomeMinor, 0);

    const unauthorizedDelete = await apiFetch(`/api/transactions/${salaryTxId}`, {
      method: 'DELETE',
      cookie: cookieB,
    });
    assert.equal(unauthorizedDelete.status, 404);
  });

  await t.test('5. Budget creation & 50%/80%/100% alert notifications', async () => {
    const now = new Date();
    const budgetRes = await apiFetch('/api/budgets', {
      method: 'POST',
      cookie: cookieA,
      body: {
        name: 'Groceries Cap',
        budgetType: 'category',
        categoryId: groceriesCatId,
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
        amount: 3000,
      },
    });
    assert.equal(budgetRes.status, 201);
    assert.equal(budgetRes.data.budget.spentMinor, 250050);
    assert.ok(budgetRes.data.budget.percentageUsed > 80);

    const notifRes = await apiFetch('/api/notifications', { cookie: cookieA });
    assert.equal(notifRes.status, 200);
    const has80Alert = notifRes.data.notifications.some((n) => n.type === 'budget_80');
    assert.equal(has80Alert, true);
  });

  await t.test('6. Category deletion safety with reassignment', async () => {
    const customCat = await apiFetch('/api/categories', {
      method: 'POST',
      cookie: cookieA,
      body: { name: 'Organic Market', type: 'expense', icon: 'ShoppingBasket', color: '#10B981' },
    });
    assert.equal(customCat.status, 201);
    const customCatId = customCat.data.category._id;

    // Move grocery tx to custom category
    await apiFetch(`/api/transactions/${groceryTxId}`, {
      method: 'PUT',
      cookie: cookieA,
      body: { categoryId: customCatId },
    });

    // Attempt delete without reassignTo -> 409 Conflict
    const conflictRes = await apiFetch(`/api/categories/${customCatId}`, {
      method: 'DELETE',
      cookie: cookieA,
    });
    assert.equal(conflictRes.status, 409);

    // Delete with safe reassignment
    const safeRes = await apiFetch(`/api/categories/${customCatId}?reassignTo=${snacksCatId}`, {
      method: 'DELETE',
      cookie: cookieA,
    });
    assert.equal(safeRes.status, 200);
  });

  await t.test('7. Vehicle management & strict full-tank-to-full-tank mileage accuracy', async () => {
    const vRes = await apiFetch('/api/vehicles', {
      method: 'POST',
      cookie: cookieA,
      body: {
        name: 'Honda City',
        vehicleType: 'Car',
        fuelType: 'Petrol',
        registrationNickname: 'KA-01-SW-2026',
        expectedMileage: 18,
      },
    });
    assert.equal(vRes.status, 201);
    vehicleId = vRes.data.vehicle._id;

    // Fill #1: Baseline full tank at 10,000 km
    const f1 = await apiFetch('/api/fuel', {
      method: 'POST',
      cookie: cookieA,
      body: {
        vehicleId,
        fuelType: 'Petrol',
        quantity: 20,
        unitPrice: 100,
        odometerReading: 10000,
        date: '2026-12-01',
        isFullTank: true,
      },
    });
    assert.equal(f1.status, 201);
    assert.equal(f1.data.record.totalCostMinor, 200000);
    assert.equal(f1.data.record.mileageCalculated, null);
    assert.equal(f1.data.record.mileageStatus, 'baseline_full');

    // Fill #2: Partial fill (10 L) at 10,250 km -> MUST NOT compute mileage alone!
    const f2 = await apiFetch('/api/fuel', {
      method: 'POST',
      cookie: cookieA,
      body: {
        vehicleId,
        fuelType: 'Petrol',
        quantity: 10,
        unitPrice: 100,
        odometerReading: 10250,
        date: '2026-12-05',
        isFullTank: false,
      },
    });
    assert.equal(f2.status, 201);
    assert.equal(f2.data.record.mileageCalculated, null);
    assert.equal(f2.data.record.mileageStatus, 'partial_pending');
    partialFuelId = f2.data.record._id;

    // Fill #3: Full tank (15 L) at 10,500 km -> Cycle distance 500 km / (10 + 15 = 25 L) = 20.0 km/L!
    const f3 = await apiFetch('/api/fuel', {
      method: 'POST',
      cookie: cookieA,
      body: {
        vehicleId,
        fuelType: 'Petrol',
        quantity: 15,
        unitPrice: 100,
        odometerReading: 10500,
        date: '2026-12-10',
        isFullTank: true,
      },
    });
    assert.equal(f3.status, 201);
    assert.equal(f3.data.record.mileageStatus, 'full_cycle_calculated');
    assert.equal(f3.data.record.mileageCalculated, 20);
    assert.equal(f3.data.record.costPerKmMinor, 500); // (1000+1500 INR)/500km = 5 INR/km = 500 paise/km

    // Delete partial fill #2 -> Fill #3 recalculates to 500 / 15 = 33.33 km/L
    const delPartial = await apiFetch(`/api/fuel/${partialFuelId}`, {
      method: 'DELETE',
      cookie: cookieA,
    });
    assert.equal(delPartial.status, 200);

    const fuelList = await apiFetch(`/api/fuel?vehicleId=${vehicleId}`, { cookie: cookieA });
    const latest = fuelList.data.records.find((r) => r.odometerReading === 10500);
    assert.equal(latest.mileageCalculated, 33.33);
  });

  await t.test('8. Savings goals & bill reminders', async () => {
    const goal = await apiFetch('/api/savings', {
      method: 'POST',
      cookie: cookieA,
      body: {
        name: 'Emergency Fund',
        targetAmount: 10000,
        currentSavings: 4000,
        targetDate: '2027-06-01',
      },
    });
    assert.equal(goal.status, 201);
    assert.equal(goal.data.goal.progressPercentage, 40);

    const contrib = await apiFetch(`/api/savings/${goal.data.goal._id}/contribute`, {
      method: 'POST',
      cookie: cookieA,
      body: { amount: 6000 },
    });
    assert.equal(contrib.status, 200);
    assert.equal(contrib.data.goal.status, 'completed');

    const bill = await apiFetch('/api/reminders', {
      method: 'POST',
      cookie: cookieA,
      body: {
        name: 'Fiber Internet',
        amount: 999,
        dueDate: new Date().toISOString().slice(0, 10),
        recurrence: 'monthly',
      },
    });
    assert.equal(bill.status, 201);

    const paid = await apiFetch(`/api/reminders/${bill.data.reminder._id}/pay`, {
      method: 'POST',
      cookie: cookieA,
      body: { recordTransaction: true },
    });
    assert.equal(paid.status, 200);
    assert.equal(paid.data.reminder.status, 'paid');
    assert.ok(paid.data.nextReminder);
  });

  await t.test('9. Family workspace RBAC (viewer blocked from mutations)', async () => {
    const fam = await apiFetch('/api/family', {
      method: 'POST',
      cookie: cookieA,
      body: { name: 'Sharma Household', sharedMonthlyBudget: 40000 },
    });
    assert.equal(fam.status, 201);
    familyId = fam.data.group._id;
    inviteCode = fam.data.group.inviteCode;

    // Invite User B as viewer
    const inv = await apiFetch(`/api/family/${familyId}/invite`, {
      method: 'POST',
      cookie: cookieA,
      body: { email: 'priya@spendwise.test', role: 'viewer' },
    });
    assert.equal(inv.status, 201);

    // User B joins with invite code
    const join = await apiFetch('/api/family/join', {
      method: 'POST',
      cookie: cookieB,
      body: { inviteCode },
    });
    assert.equal(join.status, 200);

    // User B (viewer) attempts to create shared transaction -> 403 Forbidden
    const blockedTx = await apiFetch('/api/expenses', {
      method: 'POST',
      cookie: cookieB,
      body: {
        title: 'Unauthorized Family Expense',
        amount: 500,
        date: new Date().toISOString().slice(0, 10),
      },
    });
    assert.equal(blockedTx.status, 403);
  });

  await t.test('10. Analytics, PDF & Excel report exports', async () => {
    // Switch User A back to personal for report test
    await apiFetch('/api/users/profile', {
      method: 'PUT',
      cookie: cookieA,
      body: { workspaceMode: 'personal' },
    });

    const analytics = await apiFetch('/api/analytics?period=this_year', { cookie: cookieA });
    assert.equal(analytics.status, 200);
    assert.ok(Array.isArray(analytics.data.monthlyIncomeVsExpense));

    const pdf = await apiFetch('/api/reports/pdf?period=this_month', { cookie: cookieA });
    assert.equal(pdf.status, 200);
    assert.ok(pdf.data.subarray(0, 4).toString() === '%PDF');

    const xlsx = await apiFetch('/api/reports/excel?period=this_month', { cookie: cookieA });
    assert.equal(xlsx.status, 200);
    // ZIP/XLSX magic bytes PK
    assert.equal(xlsx.data[0], 0x50);
    assert.equal(xlsx.data[1], 0x4b);
  });

  await t.test('11. Student login, registration & Study Plan CRUD + isolation', async () => {
    const stuReg = await apiFetch('/api/auth/student/register', {
      method: 'POST',
      body: {
        fullName: 'Ananya Verma',
        email: 'ananya@college.edu',
        password: 'password123',
        confirmPassword: 'password123',
        institution: 'National Tech University',
        courseOrGrade: 'B.Tech CS',
        dailyTargetHours: 5,
      },
    });
    assert.equal(stuReg.status, 201);
    assert.equal(stuReg.data.user.accountType, 'student');
    assert.equal(stuReg.data.user.studentProfile.institution, 'National Tech University');

    const stuLogin = await apiFetch('/api/auth/student/login', {
      method: 'POST',
      body: {
        email: 'ananya@college.edu',
        password: 'password123',
      },
    });
    assert.equal(stuLogin.status, 200);
    const cookieStudent = stuLogin.cookie;

    const createPlan = await apiFetch('/api/study-plans', {
      method: 'POST',
      cookie: cookieStudent,
      body: {
        title: 'Graph Algorithms Revision',
        subject: 'Computer Science',
        topic: 'Dijkstra & Bellman-Ford',
        priority: 'high',
        scheduledDate: new Date().toISOString().slice(0, 10),
        startTime: '18:00',
        endTime: '19:30',
        plannedMinutes: 90,
      },
    });
    assert.equal(createPlan.status, 201);
    const planId = createPlan.data.plan._id;

    // Log 30 min -> status shifts to in_progress
    const log30 = await apiFetch(`/api/study-plans/${planId}/progress`, {
      method: 'PATCH',
      cookie: cookieStudent,
      body: { addMinutes: 30 },
    });
    assert.equal(log30.status, 200);
    assert.equal(log30.data.plan.completedMinutes, 30);
    assert.equal(log30.data.plan.status, 'in_progress');

    // User A cannot delete Student's study plan
    const blocked = await apiFetch(`/api/study-plans/${planId}`, {
      method: 'DELETE',
      cookie: cookieA,
    });
    assert.equal(blocked.status, 404);

    const listStu = await apiFetch('/api/study-plans', { cookie: cookieStudent });
    assert.equal(listStu.status, 200);
    assert.equal(listStu.data.plans.length, 1);
    assert.equal(listStu.data.summary.totalPlannedHours, 1.5);
  });
});

