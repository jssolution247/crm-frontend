import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Line,
  ComposedChart,
  Area,
  LabelList
} from 'recharts';
import Card from 'react-bootstrap/Card';
import Form from 'react-bootstrap/Form';
import api from '../../api/axios';
import socketService from '../../services/socketService';
import styled from 'styled-components';

const StyledSelect = styled.select`
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%2315803d' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 1rem center;
  background-size: 12px;
  border: 0;
  background-color: #f0fdf4;
  color: #15803d;
  font-weight: 700;
  font-size: 0.95rem;
  border-radius: 12px;
  padding: 8px 40px 8px 16px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(22, 163, 74, 0.1);
  transition: all 0.2s ease;
  outline: none;

  &:hover {
    background-color: #dcfce7;
    box-shadow: 0 6px 16px rgba(22, 163, 74, 0.15);
  }
  
  &:focus {
    box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.2);
  }
`;

// Custom tooltip component for better formatting
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-dark border border-secondary rounded p-3" style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
        <p className="text-white fw-bold mb-2">{label}</p>
        {payload.map((entry, index) => {
          // Force readable colors on dark background
          const textColor = entry.name === 'Contracts' ? '#FFFFFF' : entry.color;
          return (
            <p key={index} className="mb-1" style={{ color: textColor }}>
              {entry.dataKey === 'revenue'
                ? `Revenue: ₹${Number(entry.value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : `${entry.name}: ${entry.value}`}
            </p>
          );
        })}
      </div>
    );
  }
  return null;
};

const RevenueContractsChart = ({ currentStats }) => {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState('');

  const fetchChartData = React.useCallback(async () => {
    try {
      setLoading(true);
      // Fetch revenue reports which contain both contracts and revenue data
      const response = await api.get('/appointments/revenue/reports');
      const reports = response.data;

      // Build a continuous month series from earliest to latest, filling gaps
      const sorted = [...reports].sort((a, b) => new Date(a.year, a.month - 1) - new Date(b.year, b.month - 1));
      const now = new Date();
      const currentKey = `${now.getFullYear()}-${now.getMonth() + 1}`;

      if (sorted.length === 0) {
        setChartData([]);
        // Force selected year to current year so displayedData can run
        setSelectedYear(String(now.getFullYear()));
        setLoading(false);
        return;
      }

      const start = { year: sorted[0].year, month: sorted[0].month };
      const end = { year: sorted[sorted.length - 1].year, month: sorted[sorted.length - 1].month };

      // Helper to iterate months between start and end inclusive
      const monthsBetween = (sy, sm, ey, em) => {
        const out = [];
        let y = sy, m = sm;
        while (y < ey || (y === ey && m <= em)) {
          out.push({ year: y, month: m });
          m += 1;
          if (m > 12) { m = 1; y += 1; }
        }
        return out;
      };

      const byKey = new Map(sorted.map(r => [`${r.year}-${r.month}`, r]));
      const full = monthsBetween(start.year, start.month, end.year, end.month).map(({ year, month }) => {
        const found = byKey.get(`${year}-${month}`);
        const revenue = found ? parseFloat(found.netSales) : 0;
        const contracts = found ? (found.totalContracts || 0) : 0;
        const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'short' });
        const key = `${year}-${month}`;
        return {
          name: `${monthName} ${year.toString().slice(2)}`,
          contracts,
          revenue,
          month,
          year,
          key,
          isCurrent: key === currentKey,
        };
      });

      setChartData(full);
      // Always default to current year if available, otherwise use latest year
      const currentYear = now.getFullYear().toString();
      const availableYears = full.map(d => d.year);
      if (availableYears.includes(parseInt(currentYear))) {
        setSelectedYear(currentYear);
      } else {
        setSelectedYear(currentYear);
      }
    } catch (error) {
      console.error('Error fetching chart data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChartData();
  }, [fetchChartData]);

  // Real-time updates via socket: when an appointment changes, refresh the chart
  useEffect(() => {
    const socket = socketService?.socket;
    if (!socket) return;
    const handleAppointmentUpdated = () => {
      fetchChartData();
    };
    socket.on('appointmentUpdated', handleAppointmentUpdated);
    // Refetch on reconnect to recover missed updates
    socket.on('connect', handleAppointmentUpdated);
    return () => {
      socket.off('appointmentUpdated', handleAppointmentUpdated);
      socket.off('connect', handleAppointmentUpdated);
    };
  }, [fetchChartData]);

  // Years available for selection
  const yearsAvailable = React.useMemo(() => {
    const set = new Set(chartData.map(d => d.year));
    // Always ensure current year is an option
    set.add(new Date().getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  }, [chartData]);

  // Build map for quick lookup
  const dataByYearMonth = React.useMemo(() => {
    const m = new Map();
    chartData.forEach(d => m.set(`${d.year}-${d.month}`, d));
    return m;
  }, [chartData]);

  // Display exactly 12 months for the selected year with zero fill
  const displayedData = React.useMemo(() => {
    if (!selectedYear) return [];
    const y = Number(selectedYear);
    const now = new Date();
    const currentKey = `${now.getFullYear()}-${now.getMonth() + 1}`;
    const arr = [];
    for (let m = 1; m <= 12; m++) {
      const key = `${y}-${m}`;
      const monthName = new Date(y, m - 1).toLocaleString('default', { month: 'short' });
      const found = dataByYearMonth.get(key);
      const isCurrent = key === currentKey;

      let revenue = found ? (found.revenue || 0) : 0;
      let contracts = found ? (found.contracts || 0) : 0;

      // Override with live stats if this is the current month and we have stats prop
      if (isCurrent && currentStats) {
        revenue = currentStats.sales || 0;
        contracts = currentStats.signed || 0;
      }

      arr.push({
        name: `${monthName} ${String(y).slice(2)}`,
        contracts,
        revenue,
        month: m,
        year: y,
        key,
        isCurrent
      });
    }
    return arr;
  }, [selectedYear, dataByYearMonth, currentStats]);

  // Build year -> months map for dropdown to show all months clearly
  const monthsByYear = React.useMemo(() => {
    const map = new Map();
    chartData.forEach(d => {
      if (!map.has(d.year)) map.set(d.year, []);
      map.get(d.year).push(d);
    });
    // sort years desc, months asc
    const years = Array.from(map.keys()).sort((a, b) => b - a);
    const result = years.map(y => ({
      year: y,
      months: map.get(y).sort((a, b) => a.month - b.month)
    }));
    return result;
  }, [chartData]);

  // Removed MoM KPI (previously used with month selection)

  // Calculate totals for the selected year
  const yearTotals = React.useMemo(() => {
    return displayedData.reduce((acc, curr) => ({
      revenue: acc.revenue + (curr.revenue || 0),
      contracts: acc.contracts + (curr.contracts || 0)
    }), { revenue: 0, contracts: 0 });
  }, [displayedData]);

  if (loading && !displayedData.length) {
    return (
      <Card className="mb-4 shadow-sm border-0 bg-transparent">
        <Card.Header className="border-0 bg-transparent">
          <div className="d-flex justify-content-between align-items-center">
            {/* Gradient Title Loader */}
            <Card.Title as="h6" className="mb-0" style={{
              background: 'linear-gradient(90deg, #14532d, #16a34a)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontWeight: 800
            }}>
              Revenue & Contracts Overview
            </Card.Title>
            <div className="spinner-border spinner-border-sm text-success" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          <div className="d-flex justify-content-center align-items-center" style={{ height: '300px' }}>
            <div className="text-center">
              <div className="spinner-border text-success" role="status" style={{ width: '2rem', height: '2rem' }}></div>
              <p className="mt-2" style={{ color: '#475569', fontSize: '0.9rem' }}>Loading data...</p>
            </div>
          </div>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="mb-4 border-0" style={{
      background: 'rgba(255, 255, 255, 0.7)',
      backdropFilter: 'blur(10px)',
      borderRadius: '20px',
      boxShadow: '0 8px 32px rgba(31, 38, 135, 0.1)',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      <Card.Header className="border-0 bg-transparent pt-4 px-4 pb-2" style={{ flexShrink: 0 }}>
        <div className="d-flex justify-content-between align-items-center w-100 gap-3">
          <div className="d-flex flex-column">
            <Card.Title as="h5" className="mb-2" style={{
              background: 'linear-gradient(135deg, #14532d 0%, #15803d 50%, #16a34a 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontWeight: 800,
              letterSpacing: '-0.5px'
            }}>
              Revenue & Contracts Overview
            </Card.Title>
            <div className="d-flex align-items-center gap-3">
              <div className="d-flex align-items-center gap-2">
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Yearly Revenue</span>
                <span style={{ fontSize: '1.1rem', color: '#15803d', fontWeight: 800 }}>
                  ₹{yearTotals.revenue.toLocaleString('en-IN')}
                </span>
              </div>
              <div style={{ width: 1, height: 16, background: '#cbd5e1' }}></div>
              <div className="d-flex align-items-center gap-2">
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Contracts</span>
                <span style={{ fontSize: '1.1rem', color: '#0f172a', fontWeight: 800 }}>
                  {yearTotals.contracts}
                </span>
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center">
            <StyledSelect
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              {yearsAvailable.map(y => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </StyledSelect>
          </div>
        </div>
      </Card.Header>
      <Card.Body className="px-2 pt-2 pb-2" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, width: '100%', position: 'relative', minHeight: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={displayedData}
              margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
            >
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <filter id="shadow" height="130%">
                  <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="rgba(34, 197, 94, 0.3)" />
                </filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(226, 232, 240, 0.8)" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                dy={10}
              />
              <YAxis
                yAxisId="left"
                orientation="left"
                stroke="#16a34a"
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => value > 0 ? value : ''}
                width={30}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#22c55e"
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => value > 0 ? `₹${(value / 1000).toFixed(0)}k` : ''}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ stroke: '#22c55e', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              {/* Revenue Area */}
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="revenue"
                name="Revenue (₹)"
                stroke="#22c55e"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#revenueGradient)"
                animationDuration={1500}
                animationEasing="ease-out"
                filter="url(#shadow)"
                activeDot={{ r: 6, fill: '#fff', stroke: '#22c55e', strokeWidth: 3 }}
              >
              </Area>

              {/* Contracts Line */}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="contracts"
                name="Contracts"
                stroke="#0f172a"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 6, fill: '#0f172a', stroke: '#fff', strokeWidth: 2 }}
                animationDuration={1500}
                animationEasing="ease-out"
                strokeDasharray="4 4"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>
  );
};

export default RevenueContractsChart;