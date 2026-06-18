import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BarChart2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- Styled Components (Matching Index.jsx/Dashboard) ---

const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #f8fafc;
`;

const HeaderBar = styled.header`
  margin-bottom: 24px;
  border: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
  backdrop-filter: saturate(160%) blur(8px);
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: 0 8px 24px rgba(132,204,22,0.25);
  display: flex;
  align-items: center;
  gap: 16px;
`;

const BackButton = styled.button`
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(163,230,53,0.4);
  border-radius: 12px;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #14532d;
  transition: all 0.2s;
  &:hover {
    background: #ffffff;
    transform: translateX(-2px);
    box-shadow: 0 4px 12px rgba(132,204,22,0.2);
  }
`;

const Title = styled.h1`
  font-size: 1.5rem;
  margin: 0;
  font-weight: 800;
  letter-spacing: 0.2px;
  background: linear-gradient(90deg, #14532d, #15803d);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const GlassPanel = styled(motion.div)`
  border: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(255,255,255,0.9), rgba(236,252,203,0.4));
  backdrop-filter: blur(12px) saturate(160%);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.1);
  margin-bottom: 24px;
  position: relative;
  overflow: hidden;
`;

const MonthGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
  margin-top: 20px;
`;

const MonthCheckbox = styled.label`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border: 1px solid ${p => p.checked ? '#84cc16' : 'rgba(0,0,0,0.05)'};
  background: ${p => p.checked ? 'linear-gradient(135deg, #ecfccb, #f7fee7)' : '#ffffff'};
  border-radius: 12px;
  cursor: pointer;
  font-weight: 600;
  color: ${p => p.checked ? '#14532d' : '#64748b'};
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: ${p => p.checked ? '0 4px 12px rgba(132,204,22,0.15)' : 'none'};

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  }

  input {
    accent-color: #65a30d;
    width: 16px;
    height: 16px;
  }
`;

const GradientButton = styled.button`
  border: 0;
  color: #14532d;
  font-weight: 700;
  padding: 12px 28px;
  border-radius: 12px;
  background: linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%);
  box-shadow: 0 6px 16px rgba(34,197,94,0.28);
  transition: all 0.2s ease;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  
  &:hover:not(:disabled) { 
    transform: translateY(-2px); 
    box-shadow: 0 10px 24px rgba(34,197,94,0.35); 
    filter: brightness(1.05); 
  }
  &:active:not(:disabled) { transform: translateY(0); }
  &:disabled {
    opacity: 0.6;
    cursor: default;
    filter: grayscale(0.5);
  }
`;

const SectionTitle = styled.h3`
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Comparison = () => {
    const navigate = useNavigate();
    const [availableMonths, setAvailableMonths] = useState([]);
    const [selectedMonths, setSelectedMonths] = useState([]);
    const [chartData, setChartData] = useState([]);
    const [loading, setLoading] = useState(false);

    // Generate last 12 months for selection
    useEffect(() => {
        const months = [];
        const today = new Date();
        for (let i = 0; i < 12; i++) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            months.push({
                label: d.toLocaleString('default', { month: 'long', year: 'numeric' }),
                value: `${d.getMonth() + 1}-${d.getFullYear()}`,
                month: d.getMonth() + 1,
                year: d.getFullYear(),
                date: d
            });
        }
        setAvailableMonths(months);
        // Default select current and previous month
        setSelectedMonths([months[0].value, months[1].value]);
    }, []);

    const toggleMonth = (val) => {
        setSelectedMonths(prev => {
            if (prev.includes(val)) {
                return prev.filter(v => v !== val);
            } else {
                if (prev.length >= 6) return prev; // Limit to 6
                return [...prev, val];
            }
        });
    };

    const fetchData = async () => {
        if (selectedMonths.length === 0) return;
        setLoading(true);
        setChartData([]);

        try {
            // Sort selected months chronologically
            const sortedSelection = selectedMonths.map(val => {
                const [m, y] = val.split('-');
                return { month: parseInt(m), year: parseInt(y), value: val };
            }).sort((a, b) => {
                if (a.year !== b.year) return a.year - b.year;
                return a.month - b.month;
            });

            const promises = sortedSelection.map(async ({ month, year, value }) => {
                // Fetch Sales Data
                let salesData = { totalRevenue: 0, netSales: 0 };
                try {
                    const res = await api.get(`/appointments/revenue/report/${month}/${year}`);
                    if (res.data) {
                        salesData = res.data;
                    }
                } catch (err) {
                    // Ignore errors, assume 0
                }

                const monthLabel = new Date(year, month - 1).toLocaleString('default', { month: 'short', year: '2-digit' });
                return {
                    name: monthLabel,
                    originalName: new Date(year, month - 1).toLocaleString('default', { month: 'long' }),
                    ...salesData
                };
            });

            const results = await Promise.all(promises);
            setChartData(results);
        } catch (error) {
            console.error("Error fetching comparison data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(val);
    };

    // Custom Tooltip
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div style={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
                }}>
                    <p style={{ margin: '0 0 8px', fontWeight: 'bold', color: '#0f172a' }}>{label}</p>
                    {payload.map((entry, index) => (
                        <div key={index} style={{ color: entry.fill, fontSize: '0.9rem', marginBottom: 4, fontWeight: 600 }}>
                            {entry.name}: {formatCurrency(entry.value)}
                        </div>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <Page>
            <HeaderBar>
                <BackButton onClick={() => navigate('/index')}>
                    <ArrowLeft size={20} />
                </BackButton>
                <Title>Statistics Comparison</Title>
            </HeaderBar>

            <AnimatePresence mode="wait">
                <GlassPanel
                    key="selection-panel"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <SectionTitle>Select Months</SectionTitle>
                            <span style={{ color: '#64748b', fontSize: '0.9rem' }}>Choose up to 6 months to compare performance</span>
                        </div>
                        <GradientButton onClick={fetchData} disabled={loading || selectedMonths.length === 0}>
                            {loading ? 'Analyzing...' : <>Compare Analysis <BarChart2 size={18} /></>}
                        </GradientButton>
                    </div>

                    <MonthGrid>
                        {availableMonths.map((m) => (
                            <MonthCheckbox key={m.value} checked={selectedMonths.includes(m.value)}>
                                <input
                                    type="checkbox"
                                    checked={selectedMonths.includes(m.value)}
                                    onChange={() => toggleMonth(m.value)}
                                />
                                {m.label}
                            </MonthCheckbox>
                        ))}
                    </MonthGrid>
                </GlassPanel>

                {chartData.length > 0 && (
                    <GlassPanel
                        key="chart-panel"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                    >
                        <SectionTitle style={{ marginBottom: 24, fontSize: '1.25rem' }}>
                            <div style={{ width: 8, height: 24, background: '#84cc16', borderRadius: 4 }}></div>
                            Sales Revenue Analysis
                        </SectionTitle>

                        <div style={{ height: 450, width: '100%' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }} barGap={20}>
                                    <defs>
                                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#84cc16" stopOpacity={0.9} />
                                            <stop offset="95%" stopColor="#84cc16" stopOpacity={0.4} />
                                        </linearGradient>
                                        <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.9} />
                                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.4} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" verticalFill={['rgba(236,252,203,0.3)', 'transparent']} />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748b', fontWeight: 600, fontSize: 13 }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#94a3b8' }}
                                        tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                                    />
                                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                                    <Legend
                                        wrapperStyle={{ paddingTop: 20 }}
                                        formatter={(val) => <span style={{ color: '#475569', fontWeight: 600 }}>{val}</span>}
                                    />
                                    <Bar
                                        dataKey="totalRevenue"
                                        name="Total Revenue"
                                        fill="url(#colorTotal)"
                                        radius={[8, 8, 0, 0]}
                                        animationDuration={1500}
                                        animationBegin={200}
                                    />
                                    <Bar
                                        dataKey="netSales"
                                        name="Net Sales"
                                        fill="url(#colorNet)"
                                        radius={[8, 8, 0, 0]}
                                        animationDuration={1500}
                                        animationBegin={500}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassPanel>
                )}
            </AnimatePresence>
        </Page>
    );
};

export default Comparison;
