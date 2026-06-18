import React from 'react';
import Card from 'react-bootstrap/Card';
import { ArrowDown, ArrowUp } from 'lucide-react';
import classNames from 'classnames';

const StatCard = ({ title, value, icon, change, className, subtitle }) => {
  return (
    <Card className={classNames('overflow-hidden border-0 bg-dark text-white', className)}>
      <Card.Body className="p-4">
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <small className="text-muted">{title}</small>
            <h4 className="mt-1 fw-bold">{value}</h4>
            
            {subtitle && (
              <small className="text-muted d-block mt-1">{subtitle}</small>
            )}

            {change && (
              <div className="mt-2 d-flex align-items-center">
                {change.trend === 'up' ? (
                  <ArrowUp size={16} className="me-1 text-success" />
                ) : change.trend === 'down' ? (
                  <ArrowDown size={16} className="me-1 text-danger" />
                ) : null}

                <span
                  className={classNames({
                    'text-success': change.trend === 'up',
                    'text-danger': change.trend === 'down',
                    'text-muted': change.trend === 'neutral',
                    'fw-medium': true,
                  })}
                >
                  {Math.abs(change.value)}% from last month
                </span>
              </div>
            )}
          </div>

          <div className="d-flex align-items-center justify-content-center rounded-circle bg-secondary" style={{ width: 52, height: 52 }}>
            <div className="text-primary">
              {icon}
            </div>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
};

export default StatCard;



