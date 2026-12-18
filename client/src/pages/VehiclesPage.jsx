import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Car,
  Fuel,
  Gauge,
  Route,
  Plus,
  Edit2,
  Trash2,
  Info,
  IndianRupee,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency, formatDateShort, fromMinorUnits, toInputDate } from '../utils/currency.js';
import StatCard from '../components/ui/StatCard.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const VEHICLE_TYPES = ['Bike', 'Scooter', 'Car', 'Auto Rickshaw', 'Van', 'Bus', 'Truck', 'Other'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric'];

export default function VehiclesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [fuelData, setFuelData] = useState({
    records: [],
    summary: {},
    monthlyTrend: [],
    vehicleComparison: [],
  });
  const [loading, setLoading] = useState(true);

  const [vehicleModal, setVehicleModal] = useState({ open: false, editing: null });
  const [fuelModal, setFuelModal] = useState({ open: false, editing: null });
  const [deleteTarget, setDeleteTarget] = useState({ type: '', item: null });

  const vehicleForm = useForm({
    defaultValues: {
      name: '',
      vehicleType: 'Car',
      fuelType: 'Petrol',
      registrationNickname: '',
      expectedMileage: '',
      notes: '',
    },
  });

  const fuelForm = useForm({
    defaultValues: {
      vehicleId: '',
      fuelType: 'Petrol',
      quantity: '',
      unitPrice: '',
      odometerReading: '',
      date: toInputDate(),
      isFullTank: true,
      notes: '',
    },
  });

  const watchedVehicleId = fuelForm.watch('vehicleId');
  const watchedQty = fuelForm.watch('quantity');
  const watchedPrice = fuelForm.watch('unitPrice');
  const watchedOdo = fuelForm.watch('odometerReading');
  const selectedModalVehicle = vehicles.find((v) => v._id === watchedVehicleId);
  const prevOdo = selectedModalVehicle?.currentOdometer || 0;
  const estimatedDistance =
    !fuelModal.editing && Number(watchedOdo) > prevOdo && prevOdo > 0
      ? (Number(watchedOdo) - prevOdo).toFixed(1)
      : null;

  const computedTotalPreview =
    Number(watchedQty) > 0 && Number(watchedPrice) > 0
      ? (Number(watchedQty) * Number(watchedPrice)).toFixed(2)
      : '0.00';

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [vRes, fRes] = await Promise.all([
        api.get('/vehicles'),
        api.get('/fuel', { params: selectedVehicleId ? { vehicleId: selectedVehicleId } : {} }),
      ]);
      setVehicles(vRes.data.vehicles || []);
      setFuelData(fRes.data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load vehicle analytics');
    } finally {
      setLoading(false);
    }
  }, [selectedVehicleId, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openVehicleModal = (v = null) => {
    if (v) {
      vehicleForm.reset({
        name: v.name,
        vehicleType: v.vehicleType,
        fuelType: v.fuelType,
        registrationNickname: v.registrationNickname || '',
        expectedMileage: v.expectedMileage || '',
        notes: v.notes || '',
      });
    } else {
      vehicleForm.reset({
        name: '',
        vehicleType: 'Car',
        fuelType: 'Petrol',
        registrationNickname: '',
        expectedMileage: '',
        notes: '',
      });
    }
    setVehicleModal({ open: true, editing: v });
  };

  const openFuelModal = (rec = null) => {
    if (rec) {
      fuelForm.reset({
        vehicleId: rec.vehicleId?._id || rec.vehicleId,
        fuelType: rec.fuelType,
        quantity: rec.quantity,
        unitPrice: fromMinorUnits(rec.unitPriceMinor, currency),
        odometerReading: rec.odometerReading,
        date: toInputDate(rec.date),
        isFullTank: Boolean(rec.isFullTank),
        notes: rec.notes || '',
      });
    } else {
      const defaultVehicle = vehicles.find((v) => v._id === selectedVehicleId) || vehicles[0];
      fuelForm.reset({
        vehicleId: defaultVehicle?._id || '',
        fuelType: defaultVehicle?.fuelType || 'Petrol',
        quantity: '',
        unitPrice: '',
        odometerReading: defaultVehicle?.currentOdometer || '',
        date: toInputDate(),
        isFullTank: true,
        notes: '',
      });
    }
    setFuelModal({ open: true, editing: rec });
  };

  const submitVehicle = async (values) => {
    try {
      if (vehicleModal.editing) {
        await api.put(`/vehicles/${vehicleModal.editing._id}`, values);
        toast.success('Vehicle updated');
      } else {
        await api.post('/vehicles', values);
        toast.success('Vehicle registered');
      }
      setVehicleModal({ open: false, editing: null });
      loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save vehicle');
    }
  };

  const submitFuel = async (values) => {
    try {
      if (fuelModal.editing) {
        await api.put(`/fuel/${fuelModal.editing._id}`, values);
        toast.success('Fuel entry updated & mileage recalculated');
      } else {
        await api.post('/fuel', values);
        toast.success('Fuel fill logged & mileage recalculated');
      }
      setFuelModal({ open: false, editing: null });
      loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save fuel entry');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget.item) return;
    try {
      if (deleteTarget.type === 'vehicle') {
        await api.delete(`/vehicles/${deleteTarget.item._id}`);
        if (selectedVehicleId === deleteTarget.item._id) setSelectedVehicleId('');
        toast.success('Vehicle deleted');
      } else {
        await api.delete(`/fuel/${deleteTarget.item._id}`);
        toast.success('Fuel entry deleted & mileage recalculated');
      }
      setDeleteTarget({ type: '', item: null });
      loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Delete failed');
    }
  };

  const summary = fuelData.summary || {};
  const monthlyChartData = (fuelData.monthlyTrend || []).map((m) => ({
    ...m,
    cost: fromMinorUnits(m.totalCostMinor, currency),
  }));

  const comparisonData = (fuelData.vehicleComparison || []).map((v) => ({
    ...v,
    cost: fromMinorUnits(v.totalCostMinor, currency),
  }));

  const statusBadge = (status) => {
    switch (status) {
      case 'full_cycle_calculated':
        return (
          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            Full-Tank Cycle
          </span>
        );
      case 'baseline_full':
        return (
          <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            Baseline Full Tank
          </span>
        );
      case 'partial_pending':
        return (
          <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            Partial (Pending Full)
          </span>
        );
      default:
        return (
          <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
            Insufficient Data
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="">All Registered Vehicles ({vehicles.length})</option>
            {vehicles.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name} ({v.vehicleType} • {v.fuelType})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openVehicleModal(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-800 shadow-soft hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <Car className="h-4 w-4 text-blue-500" />
            Register Vehicle
          </button>
          <button
            type="button"
            disabled={vehicles.length === 0}
            onClick={() => openFuelModal(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-600 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Log Fuel Fill
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Fuel Expenses"
          value={formatCurrency(summary.totalFuelCostMinor || 0, currency)}
          subtitle="Cumulative spend"
          icon={IndianRupee}
          accent="rose"
        />
        <StatCard
          title="Total Fuel Purchased"
          value={`${summary.totalFuelQuantity || 0} units`}
          subtitle="Litres / kg / kWh"
          icon={Fuel}
          accent="amber"
        />
        <StatCard
          title="Distance Travelled"
          value={`${summary.totalDistance || 0} km`}
          subtitle="Between recorded fills"
          icon={Route}
          accent="blue"
        />
        <StatCard
          title="Average Mileage"
          value={summary.avgMileage ? `${summary.avgMileage} km/u` : '—'}
          subtitle="Full-tank-to-full-tank"
          icon={Gauge}
          accent="emerald"
        />
        <StatCard
          title="Cost Per KM"
          value={summary.avgCostPerKmMinor ? formatCurrency(summary.avgCostPerKmMinor, currency) : '—'}
          subtitle="Completed full cycles"
          icon={Car}
          accent="indigo"
        />
      </div>

      {/* Registered Vehicles Cards */}
      {vehicles.length === 0 && !loading ? (
        <EmptyState
          title="No vehicles registered yet"
          description="Add your bike, scooter, car, or commercial vehicle to track fuel costs and true full-tank-to-full-tank mileage."
          actionLabel="Register Your First Vehicle"
          onAction={() => openVehicleModal(null)}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <div
              key={v._id}
              className={`rounded-2xl border bg-white p-4 shadow-soft transition dark:bg-gray-900 ${
                selectedVehicleId === v._id
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-gray-200 dark:border-gray-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  onClick={() => setSelectedVehicleId((prev) => (prev === v._id ? '' : v._id))}
                  className="cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {v.vehicleType}
                    </span>
                    <span className="text-xs font-medium text-gray-500">{v.fuelType}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-gray-900 dark:text-white">
                    {v.name}
                  </h3>
                  {v.registrationNickname && (
                    <p className="text-xs text-gray-500">{v.registrationNickname}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openVehicleModal(v)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
                    aria-label="Edit vehicle"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'vehicle', item: v })}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                    aria-label="Delete vehicle"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-gray-100 pt-3 text-xs dark:border-gray-800">
                <div>
                  <span className="text-gray-500">Fuel Spend</span>
                  <p className="font-semibold tabular-nums text-gray-900 dark:text-white">
                    {formatCurrency(v.stats?.totalCostMinor || 0, currency)}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Avg Mileage</span>
                  <p className="font-semibold tabular-nums text-emerald-600">
                    {v.stats?.avgMileage ? `${v.stats.avgMileage} km/u` : '—'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Odometer</span>
                  <p className="font-semibold tabular-nums text-gray-900 dark:text-white">
                    {v.currentOdometer || 0} km
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      {vehicles.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Monthly Fuel Consumption & Spend
            </h2>
            <div className="mt-4 h-64">
              {monthlyChartData.length === 0 ? (
                <p className="py-20 text-center text-xs text-gray-500">Log fuel entries to see monthly trends.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                    <XAxis dataKey="monthKey" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="cost" name={`Fuel Cost (${currency})`} fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="totalQuantity" name="Fuel Quantity" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Vehicle-wise Fuel Expense Comparison
            </h2>
            <div className="mt-4 h-64">
              {comparisonData.length === 0 ? (
                <p className="py-20 text-center text-xs text-gray-500">No comparison data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                    <XAxis dataKey="vehicleName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="cost" name={`Total Cost (${currency})`} fill="#6366F1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="avgMileage" name="Avg Mileage (km/u)" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fuel History Table */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-soft dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Fuel Purchase History</h2>
            <p className="text-xs text-gray-500">
              Mileage is calculated strictly from full-tank-to-full-tank odometer cycles.
            </p>
          </div>
        </div>
        {fuelData.records.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500">No fuel entries logged yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/80 text-xs font-medium text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Odometer</th>
                  <th className="px-4 py-3">Distance</th>
                  <th className="px-4 py-3">Tank</th>
                  <th className="px-4 py-3">Mileage</th>
                  <th className="px-4 py-3">Cost/KM</th>
                  <th className="px-4 py-3 text-right">Total Cost</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {fuelData.records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                    <td className="px-4 py-3 text-xs">{formatDateShort(rec.date)}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-gray-900 dark:text-white">
                      {rec.vehicleId?.name || 'Vehicle'}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {rec.quantity} {rec.fuelType === 'CNG' ? 'kg' : rec.fuelType === 'Electric' ? 'kWh' : 'L'}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">{rec.odometerReading} km</td>
                    <td className="px-4 py-3 text-xs tabular-nums">{rec.distanceTravelled} km</td>
                    <td className="px-4 py-3">{statusBadge(rec.mileageStatus)}</td>
                    <td className="px-4 py-3 text-xs font-semibold tabular-nums text-emerald-600">
                      {rec.mileageCalculated ? `${rec.mileageCalculated} km/u` : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {rec.costPerKmMinor ? formatCurrency(rec.costPerKmMinor, currency) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums">
                      {formatCurrency(rec.totalCostMinor, currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openFuelModal(rec)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'fuel', item: rec })}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Register/Edit Vehicle Modal */}
      <Modal
        isOpen={vehicleModal.open}
        onClose={() => setVehicleModal({ open: false, editing: null })}
        title={vehicleModal.editing ? 'Edit Vehicle' : 'Register Vehicle'}
      >
        <form onSubmit={vehicleForm.handleSubmit(submitVehicle)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Vehicle Name *</label>
            <input
              type="text"
              placeholder="e.g. Honda City or Activa 6G"
              {...vehicleForm.register('name', { required: 'Vehicle name is required' })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Vehicle Type</label>
              <select
                {...vehicleForm.register('vehicleType')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Fuel Type</label>
              <select
                {...vehicleForm.register('fuelType')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                {FUEL_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Registration Nickname</label>
              <input
                type="text"
                placeholder="e.g. KA-01-AB-1234"
                {...vehicleForm.register('registrationNickname')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Expected Mileage (km/unit)</label>
              <input
                type="number"
                step="0.1"
                {...vehicleForm.register('expectedMileage')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Notes</label>
            <textarea
              rows={2}
              {...vehicleForm.register('notes')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setVehicleModal({ open: false, editing: null })}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Save Vehicle
            </button>
          </div>
        </form>
      </Modal>

      {/* Log Fuel Fill Modal */}
      <Modal
        isOpen={fuelModal.open}
        onClose={() => setFuelModal({ open: false, editing: null })}
        title={fuelModal.editing ? 'Edit Fuel Entry' : 'Log Fuel Purchase'}
        subtitle="Total cost & full-tank mileage are verified automatically on the backend."
      >
        <form onSubmit={fuelForm.handleSubmit(submitFuel)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Vehicle *</label>
              <select
                disabled={Boolean(fuelModal.editing)}
                {...fuelForm.register('vehicleId', { required: true })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Fuel Type</label>
              <select
                {...fuelForm.register('fuelType')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                {FUEL_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Quantity (L/kg) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                {...fuelForm.register('quantity', { required: true, min: 0.01 })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm tabular-nums dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Price / Unit *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                {...fuelForm.register('unitPrice', { required: true, min: 0.01 })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm tabular-nums dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Total Cost ({currency})</label>
              <div className="flex h-[42px] items-center rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-semibold tabular-nums dark:border-gray-700 dark:bg-gray-800/60">
                {computedTotalPreview}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Odometer Reading (km) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                {...fuelForm.register('odometerReading', { required: true, min: 0 })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm tabular-nums dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Date *</label>
              <input
                type="date"
                {...fuelForm.register('date', { required: true })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-gray-200 p-3 text-xs dark:border-gray-700 cursor-pointer">
            <input
              type="checkbox"
              {...fuelForm.register('isFullTank')}
              className="mt-0.5 h-4 w-4 rounded text-emerald-500"
            />
            <div>
              <span className="font-semibold text-gray-900 dark:text-white">Full Tank Fill-up</span>
              <p className="mt-0.5 text-gray-500 dark:text-gray-400">
                Mileage is computed strictly between consecutive full tanks (partial fills accumulate into the next full tank).
              </p>
            </div>
          </label>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Notes</label>
            <input
              type="text"
              placeholder="Station name or trip note..."
              {...fuelForm.register('notes')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFuelModal({ open: false, editing: null })}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Save Fuel Entry
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget.item)}
        onClose={() => setDeleteTarget({ type: '', item: null })}
        onConfirm={confirmDelete}
        title={deleteTarget.type === 'vehicle' ? 'Delete Vehicle' : 'Delete Fuel Record'}
        message={
          deleteTarget.type === 'vehicle'
            ? `Delete "${deleteTarget.item?.name}" and all its fuel records?`
            : 'Delete this fuel entry? Mileage across remaining full-tank cycles will recalculate automatically.'
        }
      />
    </div>
  );
}

