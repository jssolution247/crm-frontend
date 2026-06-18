import React from 'react';
import styled from 'styled-components';
import { format } from 'date-fns';
import { Button } from 'react-bootstrap';

const GlassPanel = styled.div`
  border: 1px solid rgba(163,230,53,0.25);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);
`;

const TaskCard = ({ task, canManageTasks, currentUser, onToggleCompletion, onDelete, onViewDetails, isCompleted = false, highlight = false, onAddToReport, onToggleSelect, isSelected }) => {
    const isAssignedToUser = task.assignee?._id === currentUser?._id;

    return (
        <GlassPanel id={`task-${task._id}`} className={`mb-3 h-100 ${isCompleted ? 'opacity-75' : ''}`} style={highlight ? { boxShadow: '0 0 0 3px rgba(34,197,94,0.35)' } : undefined}>
            <div className="d-flex flex-column h-100">
                <div className="d-flex align-items-center mb-2">
                    <input
                        type="checkbox"
                        checked={task.status === "completed"}
                        onChange={(e) => { e.stopPropagation(); onToggleCompletion(task._id); }}
                        disabled={(!isAssignedToUser && !canManageTasks) || (task.status === "completed" && !canManageTasks)}
                        style={{ width: '18px', height: '18px', cursor: 'pointer', marginRight: '10px' }}
                    />
                    {onToggleSelect && (
                        <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => { e.stopPropagation(); onToggleSelect(task._id); }}
                            style={{ width: '18px', height: '18px', cursor: 'pointer', marginRight: '10px', accentColor: '#84cc16' }}
                        />
                    )}
                    <strong className={`ms-2 ${isCompleted ? 'text-decoration-line-through' : ''}`} style={{ color: '#14532d', fontSize: '1.1rem', wordBreak: 'break-word' }}>
                        {task.title}
                    </strong>
                </div>

                <div className="mb-2 d-flex flex-wrap gap-1">
                    <span className="badge" style={{ backgroundColor: '#a3e635', color: '#0b1220' }}>
                        {task.assignee?.username || "Unassigned"}
                    </span>
                    <span className={`badge ${task.priority === 'high' ? 'bg-danger' :
                        task.priority === 'medium' ? 'bg-warning' : 'bg-info'
                        }`}>
                        {task.priority}
                    </span>
                    {task.completedBy && (
                        <span className="badge" style={{ backgroundColor: '#86efac', color: '#0b1220' }}>
                            Done: {task.completedBy.username}
                        </span>
                    )}
                </div>

                <div className="text-muted mb-2 flex-grow-1" style={{ fontSize: '0.9rem' }}>
                    <div className="mb-1">Due: {format(new Date(task.dueDate), "MMM d, h:mm a")}</div>
                    {task.description && (
                        <div className="text-truncate mb-1" style={{ color: '#475569', fontSize: '0.9rem' }} title={task.description}>
                            {task.description}
                        </div>
                    )}
                    {task.notes && task.notes.length > 0 && (
                        <div className="mt-1">
                            <span className="badge bg-light text-dark border">
                                💬 {task.notes.length} Notes
                            </span>
                        </div>
                    )}
                </div>

                <div className="mt-auto pt-2 border-top d-flex gap-2">
                    <Button variant="outline-success" size="sm" className="flex-grow-1" onClick={() => onViewDetails(task)}>
                        View / Edit
                    </Button>
                    {isCompleted && onAddToReport && (
                        <Button
                            variant="primary"
                            size="sm"
                            className="flex-grow-1"
                            onClick={(e) => { e.stopPropagation(); onAddToReport(task); }}
                            title="Convert to Daily Report"
                        >
                            📝 Add to Report
                        </Button>
                    )}
                </div>
            </div>
        </GlassPanel>
    );
};

export default TaskCard;
