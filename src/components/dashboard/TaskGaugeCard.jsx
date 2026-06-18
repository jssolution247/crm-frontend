import React, { useMemo } from 'react';
import Card from 'react-bootstrap/Card';
import { useSelector } from 'react-redux';
import {
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  ResponsiveContainer,
  Legend
} from 'recharts';

// A semi-circle gauge styled to match the current lime/green dashboard
const TaskGaugeCard = () => {
  // Read tasks from redux like the dashboard
  const { items: tasks = [] } = useSelector(state => state.tasks);

  const { total, completed, pending, percent } = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const pendingTasks = totalTasks - completedTasks;
    const pct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    return {
      total: totalTasks,
      completed: completedTasks,
      pending: pendingTasks,
      percent: pct
    };
  }, [tasks]);

  // RadialBarChart expects values out of 100 for an easy gauge approach
  const data = useMemo(() => ([
    { name: 'Completed', value: percent, fill: '#22c55e' },
  ]), [percent]);

  return (
    <Card className="border-0 bg-transparent">
      <Card.Header className="border-0 bg-transparent d-flex align-items-center justify-content-between">
        <h6 className="mb-0" style={{ color: '#14532d', fontWeight: 800 }}>Tasks Overview</h6>
        <span className="badge" style={{ backgroundColor: '#86efac', color: '#0b1220' }}>{percent}%</span>
      </Card.Header>
      <Card.Body>
        <div style={{ height: 220, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              data={data}
              startAngle={180}
              endAngle={0}
              innerRadius="60%"
              outerRadius="100%"
            >
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar
                dataKey="value"
                cornerRadius={20}
                background
                clockWise
              />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>

        <div className="text-center" style={{ marginTop: -140 }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0b1220' }}>{total}</div>
          <div className="text-muted">Total Tasks</div>
        </div>

        <div className="mt-4 d-flex justify-content-between small" style={{ color: '#475569' }}>
          <div className="d-flex align-items-center">
            <span className="me-2 rounded-circle" style={{ width: 10, height: 10, backgroundColor: '#22c55e', display: 'inline-block' }} />
            Completed
          </div>
          <div>{completed}</div>
        </div>
        <div className="mt-2 d-flex justify-content-between small" style={{ color: '#475569' }}>
          <div className="d-flex align-items-center">
            <span className="me-2 rounded-circle" style={{ width: 10, height: 10, backgroundColor: '#a3e635', display: 'inline-block' }} />
            Pending
          </div>
          <div>{pending}</div>
        </div>
      </Card.Body>
    </Card>
  );
};

export default TaskGaugeCard;
