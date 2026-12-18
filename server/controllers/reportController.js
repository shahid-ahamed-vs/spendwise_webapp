import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { FuelRecord } from '../models/FuelRecord.js';
import { resolveDateRange } from '../utils/dateRange.js';
import { formatMinorCurrency, fromMinorUnits } from '../utils/currency.js';
import { resolveWorkspaceContext } from '../services/workspaceService.js';
import { attachSpentToBudgets } from '../services/budgetNotificationService.js';

export async function downloadPdfReport(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user);
    const { period = 'this_month', startDate, endDate, tzOffsetMinutes = 0 } = req.query;
    const { start, end } = resolveDateRange({ period, startDate, endDate, tzOffsetMinutes });

    const transactions = await Transaction.find({
      ...ctx.queryFilter,
      date: { $gte: start, $lte: end },
    }).sort({ date: -1 });

    const totalIncomeMinor = transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amountMinor, 0);
    const totalExpenseMinor = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amountMinor, 0);

    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="spendwise-report-${period}.pdf"`);
    doc.pipe(res);

    doc.fontSize(20).fillColor('#111827').text('SpendWise Financial Report', { align: 'left' });
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#6B7280')
      .text(
        `Account: ${req.user.fullName} (${req.user.email}) | Workspace: ${ctx.workspaceMode.toUpperCase()} | Currency: ${req.user.currency}`
      );
    doc.text(
      `Period: ${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)} | Generated: ${new Date().toISOString().slice(0, 10)}`
    );
    doc.moveDown(1);

    // Summary Box
    doc.fontSize(13).fillColor('#111827').text('Executive Summary');
    doc.moveDown(0.4);
    doc.fontSize(11).fillColor('#059669').text(`Total Income: ${formatMinorCurrency(totalIncomeMinor, req.user.currency)}`);
    doc.fillColor('#DC2626').text(`Total Expenses: ${formatMinorCurrency(totalExpenseMinor, req.user.currency)}`);
    doc
      .fillColor('#111827')
      .text(`Net Balance: ${formatMinorCurrency(totalIncomeMinor - totalExpenseMinor, req.user.currency)}`);
    doc.text(`Total Transactions: ${transactions.length}`);
    doc.moveDown(1.2);

    // Table Header
    doc.fontSize(12).fillColor('#111827').text('Transactions');
    doc.moveDown(0.5);

    if (transactions.length === 0) {
      doc.fontSize(10).fillColor('#6B7280').text('No transactions recorded in the selected date range.');
    } else {
      for (const tx of transactions.slice(0, 150)) {
        const lineY = doc.y;
        if (lineY > 740) doc.addPage();

        const dateStr = new Date(tx.date).toISOString().slice(0, 10);
        const sign = tx.type === 'income' ? '+' : '-';
        const amtStr = `${sign}${formatMinorCurrency(tx.amountMinor, req.user.currency)}`;

        doc
          .fontSize(9.5)
          .fillColor('#111827')
          .text(`${dateStr}  |  ${tx.title}  (${tx.categoryName})  [${tx.paymentMethod}]`, 45, doc.y, {
            width: 370,
            continued: true,
          });
        doc
          .fillColor(tx.type === 'income' ? '#059669' : '#DC2626')
          .text(amtStr, { align: 'right' });
        doc.moveDown(0.25);
      }
    }

    doc.end();
  } catch (err) {
    next(err);
  }
}

export async function downloadExcelReport(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user);
    const { period = 'this_month', startDate, endDate, tzOffsetMinutes = 0 } = req.query;
    const { start, end } = resolveDateRange({ period, startDate, endDate, tzOffsetMinutes });

    const now = new Date();
    const [transactions, rawBudgets, fuelRecords] = await Promise.all([
      Transaction.find({ ...ctx.queryFilter, date: { $gte: start, $lte: end } }).sort({ date: -1 }),
      Budget.find({
        ...ctx.queryFilter,
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
      }),
      FuelRecord.find({ userId: req.user._id, date: { $gte: start, $lte: end } })
        .populate('vehicleId', 'name vehicleType fuelType')
        .sort({ date: -1 }),
    ]);

    const budgets = await attachSpentToBudgets(rawBudgets, ctx.queryFilter);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SpendWise';
    workbook.created = new Date();

    const txSheet = workbook.addWorksheet('Transactions');
    txSheet.columns = [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Type', key: 'type', width: 10 },
      { header: 'Title', key: 'title', width: 28 },
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Payment Method', key: 'paymentMethod', width: 16 },
      { header: `Amount (${req.user.currency})`, key: 'amount', width: 16 },
      { header: 'Added By', key: 'addedBy', width: 18 },
      { header: 'Notes', key: 'notes', width: 32 },
    ];
    txSheet.getRow(1).font = { bold: true };

    for (const tx of transactions) {
      txSheet.addRow({
        date: new Date(tx.date).toISOString().slice(0, 10),
        type: tx.type.toUpperCase(),
        title: tx.title,
        category: tx.categoryName,
        paymentMethod: tx.paymentMethod,
        amount: fromMinorUnits(tx.amountMinor, req.user.currency),
        addedBy: tx.addedByName || req.user.fullName,
        notes: tx.notes || '',
      });
    }

    const budgetSheet = workbook.addWorksheet('Budgets');
    budgetSheet.columns = [
      { header: 'Budget Name', key: 'name', width: 24 },
      { header: 'Type', key: 'type', width: 12 },
      { header: `Limit (${req.user.currency})`, key: 'limit', width: 16 },
      { header: `Spent (${req.user.currency})`, key: 'spent', width: 16 },
      { header: `Remaining (${req.user.currency})`, key: 'remaining', width: 16 },
      { header: 'Used (%)', key: 'percent', width: 12 },
    ];
    budgetSheet.getRow(1).font = { bold: true };

    for (const b of budgets) {
      budgetSheet.addRow({
        name: b.name,
        type: b.budgetType,
        limit: fromMinorUnits(b.amountMinor, req.user.currency),
        spent: fromMinorUnits(b.spentMinor, req.user.currency),
        remaining: fromMinorUnits(b.remainingMinor, req.user.currency),
        percent: b.percentageUsed,
      });
    }

    const fuelSheet = workbook.addWorksheet('Vehicle Fuel');
    fuelSheet.columns = [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Vehicle', key: 'vehicle', width: 22 },
      { header: 'Fuel Type', key: 'fuelType', width: 12 },
      { header: 'Quantity', key: 'quantity', width: 12 },
      { header: `Total Cost (${req.user.currency})`, key: 'cost', width: 16 },
      { header: 'Odometer (km)', key: 'odometer', width: 14 },
      { header: 'Distance (km)', key: 'distance', width: 14 },
      { header: 'Full Tank', key: 'fullTank', width: 10 },
      { header: 'Mileage (km/unit)', key: 'mileage', width: 16 },
    ];
    fuelSheet.getRow(1).font = { bold: true };

    for (const f of fuelRecords) {
      fuelSheet.addRow({
        date: new Date(f.date).toISOString().slice(0, 10),
        vehicle: f.vehicleId?.name || 'Vehicle',
        fuelType: f.fuelType,
        quantity: f.quantity,
        cost: fromMinorUnits(f.totalCostMinor, req.user.currency),
        odometer: f.odometerReading,
        distance: f.distanceTravelled,
        fullTank: f.isFullTank ? 'Yes' : 'No',
        mileage: f.mileageCalculated ?? 'Pending full tank',
      });
    }

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="spendwise-report-${period}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
}

