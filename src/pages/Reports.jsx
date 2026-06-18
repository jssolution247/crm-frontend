import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import styled from 'styled-components';
import Header from "../components/layout/Header";  // Use this only if you need the Header component

// Styled components matching dashboard design
const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #ffffff;
`;

const HeaderBar = styled.header`
  margin-bottom: 16px;
  border: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
  backdrop-filter: saturate(160%) blur(8px);
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: 0 8px 24px rgba(132,204,22,0.25);
`;

const Title = styled.h1`
  font-size: 1.5rem;
  margin: 0;
  font-weight: 800;
  letter-spacing: 0.2px;
  background: linear-gradient(90deg, #84cc16, #22c55e, #a3e635);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const GlassPanel = styled.div`
  border: 1px solid rgba(163,230,53,0.25);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);
`;

const Reports = () => {
  const salesData = [
    { name: 'Jan', value: 4000 },
    { name: 'Feb', value: 3000 },
    { name: 'Mar', value: 2000 },
    { name: 'Apr', value: 2780 },
    { name: 'May', value: 1890 },
    { name: 'Jun', value: 2390 },
  ];

  const leadSourceData = [
    { name: 'Website', value: 400 },
    { name: 'Referral', value: 300 },
    { name: 'Social Media', value: 300 },
    { name: 'Email', value: 200 },
    { name: 'Events', value: 100 },
  ];

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  const teamData = [
    { name: 'John Doe', deals: 12, leads: 24 },
    { name: 'Jane Smith', deals: 8, leads: 17 },
    { name: 'Robert Johnson', deals: 15, leads: 28 },
    { name: 'Emily Davis', deals: 10, leads: 22 },
    { name: 'Michael Wilson', deals: 5, leads: 13 },
  ];

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Reports</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Sales performance, lead sources, and team activity
          </p>
        </div>
      </HeaderBar>

      <GlassPanel>
        <div className="row g-4">
        <div className="col-md-6">
          <div className="card h-100 shadow-sm">
            <div className="card-header bg-white">
              <h5 className="card-title mb-0">Monthly Sales Performance</h5>
            </div>
            <div className="card-body" style={{ height: '320px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="value" fill="#8884d8" name="Sales ($)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card h-100 shadow-sm">
            <div className="card-header bg-white">
              <h5 className="card-title mb-0">Lead Sources</h5>
            </div>
            <div className="card-body" style={{ height: '320px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={leadSourceData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {leadSourceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="card h-100 shadow-sm">
            <div className="card-header bg-white">
              <h5 className="card-title mb-0">Team Performance</h5>
            </div>
            <div className="card-body" style={{ height: '320px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={teamData}
                  margin={{ top: 20, right: 30, left: 80, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="deals" fill="#8884d8" name="Closed Deals" />
                  <Bar dataKey="leads" fill="#82ca9d" name="New Leads" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        </div>
      </GlassPanel>
    </Page>
  );
};

export default Reports;
