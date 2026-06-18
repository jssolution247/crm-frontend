import React, { useState, useEffect } from "react";
import { Button, Tabs, Tab, Spinner, Alert, InputGroup, FormControl, Form } from "react-bootstrap";
import styled from "styled-components";
import api from "../api/axios";
import { ROLES } from "../constants/roles";
import { useLocation } from "react-router-dom";
import { useSelector, useDispatch } from 'react-redux';
import { fetchQueries } from '../store/queriesSlice';
import { fetchReports, addReport, updateReport, deleteReport, clearReportStatus } from '../store/reportsSlice';
import toast from 'react-hot-toast';

// Components
import TaskCard from "../components/tasks/TaskCard";
import TaskModal from "../components/tasks/TaskModal";
import ReportModal from "../components/tasks/ReportModal";
import TechQueriesTab from "../components/tasks/TechQueriesTab";
import DailyReportsTab from "../components/tasks/DailyReportsTab";
import ConfirmationModal from '../components/common/ConfirmationModal';
import useBulkSelection from "../hooks/useBulkSelection";
import BulkActionBar from "../components/common/BulkActionBar";

// Styled components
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

const GradientButton = styled.button`
  border: 0;
  color: #14532d;
  font-weight: 700;
  padding: 10px 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%);
  box-shadow: 0 6px 16px rgba(34,197,94,0.28);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
  white-space: nowrap;
  &:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(34,197,94,0.35); filter: brightness(1.02); }
  &:active { transform: translateY(0); }
`;

const SearchBar = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
`;

// Custom styles for React Bootstrap Tabs
const StyledTabsContainer = styled.div`
  .nav-tabs {
    border-bottom: none;
    margin-bottom: 16px;
    gap: 8px;
  }
  
  .nav-link {
    border: none !important;
    background: transparent !important;
    color: #64748b !important;
    font-weight: 600;
    padding: 8px 16px;
    border-radius: 8px !important;
    transition: all 0.2s ease;
    
    &:hover {
      color: #14532d !important;
      background: rgba(163, 230, 53, 0.1) !important;
    }
    
    &.active {
      color: #14532d !important;
      background: rgba(255, 255, 255, 0.9) !important;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
      position: relative;
      
      &::after {
        content: '';
        position: absolute;
        bottom: 0px;
        left: 10%;
        right: 10%;
        height: 2px;
        background: #84cc16;
        border-radius: 2px;
      }
    }
  }
`;

const Tasks = () => {
  // --- General Tasks State ---
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [highlightedTaskId, setHighlightedTaskId] = useState(null);
  const location = useLocation();

  const [showAddTaskDialog, setShowAddTaskDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  const currentTabTasks = useSelector(state => {
    // This is just to get the current list based on active tab
    // We'll define a simpler way inside the component
    return [];
  });

  // --- General Task Filters ---
  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesPriority = filterPriority === "all" || task.priority === filterPriority;
    const matchesStatus = filterStatus === "all" || task.status === filterStatus;
    return matchesSearch && matchesPriority && matchesStatus;
  });

  const {
    selectedIds,
    toggleSelect,
    selectAll,
    clearSelection,
    isSelected,
    isAllSelected,
    isIndeterminate
  } = useBulkSelection(filteredTasks); // Using filteredTasks as the base for bulk selection

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    title: '',
    message: '',
    onConfirm: () => { }
  });

  // Task Form State
  const [taskForm, setTaskForm] = useState({
    title: "", dueDate: "", priority: "medium", assignee: "", relatedTo: "other", description: ""
  });

  const [editTaskData, setEditTaskData] = useState(null);
  const [newNote, setNewNote] = useState("");
  const [noteLoading, setNoteLoading] = useState(false);

  // --- Tech Team State ---
  const dispatch = useDispatch();
  const [showReportModal, setShowReportModal] = useState(false);
  const [activeQueryTab, setActiveQueryTab] = useState('active'); // 'active' or 'history'
  const [reportForm, setReportForm] = useState({
    _id: null,
    date: new Date().toISOString().split('T')[0],
    items: [{ project: '', client: '', task: '', description: '', status: 'Completed' }]
  });

  const { reports, loading: reportsLoading, error: reportsError, successMessage: reportSuccess } = useSelector(state => state.reports);
  const { queries } = useSelector(state => state.queries);

  // Toast Listener for Redux
  useEffect(() => {
    if (reportSuccess) {
      toast.success(reportSuccess);
      dispatch(clearReportStatus());
    }
    if (reportsError) {
      toast.error(reportsError);
      dispatch(clearReportStatus());
    }
  }, [reportSuccess, reportsError, dispatch]);

  // Fetch Data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [currentUserRes, usersRes, tasksRes] = await Promise.all([
        api.get("/users/me"),
        api.get("/users"),
        api.get("/tasks"),
      ]);

      setCurrentUser(currentUserRes.data);
      setUsers(usersRes.data);
      setTasks(Array.isArray(tasksRes.data) ? tasksRes.data : []);

      // Dispatch Redux actions if user is Tech Team, Admin, or Telecaller (for daily reports)
      const group = currentUserRes.data.userGroup?.toLowerCase().trim();

      const isTech = group === 'tech team' || group === 'techteam' || group === 'tech-team';
      const isAdminOrLeader = group === 'admin' || group === 'teamleader' || group === 'team leader' || group === ROLES.HR;
      const isTelecaller = group === 'user';

      if (isAdminOrLeader || isTech || isTelecaller) {
        dispatch(fetchQueries());
        dispatch(fetchReports());
      }

    } catch (err) {
      console.error("Error fetching data:", err);
      if (err.response?.status === 401) {
        setError("Authentication failed. Please log in again.");
      } else {
        setError("Failed to load data");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Highlight logic from URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const targetId = params.get('task');
    if (!targetId || !tasks.length) return;
    setHighlightedTaskId(targetId);
    const el = document.getElementById(`task-${targetId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const t = setTimeout(() => setHighlightedTaskId(null), 3000);
    return () => clearTimeout(t);
  }, [location.search, tasks]);

  // Roles & Permissions
  const userGroup = currentUser?.userGroup?.toLowerCase().trim();
  const canManageTasks = userGroup === 'admin' || userGroup === 'teamleader' || userGroup === 'team leader';
  // Normalize Tech Team check
  const isTechTeam = userGroup === 'tech team' || userGroup === 'techteam' || userGroup === 'tech-team';
  // Allow telecallers and HR to also see tech tabs (for daily reports submission)
  const canSeeTechTabs = canManageTasks || isTechTeam || userGroup === 'user' || userGroup === ROLES.HR;

  // --- Sorting & Pagination ---
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    // Newest first (using createdAt if available, else fallback to _id timestamp)
    const dateA = new Date(a.createdAt || parseInt(a._id.substring(0, 8), 16) * 1000);
    const dateB = new Date(b.createdAt || parseInt(b._id.substring(0, 8), 16) * 1000);
    return dateB - dateA;
  });

  const getPaginatedData = (dataset) => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return dataset.slice(indexOfFirstItem, indexOfLastItem);
  };

  const getTotalPages = (dataset) => Math.ceil(dataset.length / itemsPerPage);

  const myOpenTasks = sortedTasks.filter((t) => t.status !== "completed" && t.assignee?._id === currentUser?._id);
  const allOpenTasks = sortedTasks.filter((t) => t.status !== "completed");
  const allCompletedTasks = sortedTasks.filter((t) => t.status === "completed");

  const PaginationControls = ({ dataset }) => {
    const totalPages = getTotalPages(dataset);
    if (totalPages <= 1) return null;

    return (
      <div className="d-flex justify-content-center mt-4 gap-2">
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
          disabled={currentPage === 1}
        >
          Previous
        </Button>
        <span className="align-self-center px-2">Page {currentPage} of {totalPages}</span>
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
          disabled={currentPage === totalPages}
        >
          Next
        </Button>
      </div>
    );
  };

  // --- Tech Team Filters ---
  const relevantQueries = isTechTeam
    ? queries.filter(q => q.assignedTo === currentUser?.username || !q.assignedTo)
    : queries;

  /*
  const filteredQueries = relevantQueries.filter(q => {
    if (activeQueryTab === 'active') {
      return !q.status || q.status === 'Open' || q.status === 'In Progress';
    } else {
      return q.status === 'Resolved';
    }
  });
  */
  // Pass all relevant queries to TechQueriesTab and let it handle filtering
  const filteredQueries = relevantQueries;


  // --- General Task Handlers ---
  const handleTaskFormChange = (e) => setTaskForm({ ...taskForm, [e.target.name]: e.target.value });
  const handleEditTaskChange = (e) => setEditTaskData({ ...editTaskData, [e.target.name]: e.target.value });

  const handleAddTask = async () => {
    if (!taskForm.title || !taskForm.dueDate || !taskForm.assignee) {
      setError("Please fill in all required fields");
      return;
    }
    try {
      const res = await api.post("/tasks", { ...taskForm, dueDate: new Date(taskForm.dueDate) });
      setTasks((prev) => [...prev, res.data]);
      setShowAddTaskDialog(false);
      setTaskForm({ title: "", dueDate: "", priority: "medium", assignee: "", relatedTo: "other", description: "" });
    } catch (err) { toast.error("Failed to add task"); }
  };

  const toggleTaskCompletion = async (taskId) => {
    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;
    const newStatus = task.status === "completed" ? "pending" : "completed";
    try {
      const res = await api.patch(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data : t)));
      if (selectedTask && selectedTask._id === taskId) setSelectedTask(res.data);
    } catch (err) { toast.error("Failed to update status"); }
  };

  const handleDeleteTaskClick = (taskId) => {
    setConfirmModal({
      show: true,
      title: 'Delete Task',
      message: 'Are you sure you want to delete this task? This action cannot be undone.',
      onConfirm: () => deleteTask(taskId) // This will call the actual delete function
    });
  };

  const deleteTask = async (taskId) => {
    // Note: We don't use window.confirm here anymore, as the modal handles it
    try {
      setConfirmModal(prev => ({ ...prev, show: false })); // Close modal
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      if (selectedTask && selectedTask._id === taskId) setShowDetailDialog(false);
      toast.success("Task deleted");
    } catch (err) { toast.error("Failed to delete task"); }
  };

  const openDetailModal = (task) => {
    setSelectedTask(task);
    setEditTaskData({
      title: task.title,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : "",
      priority: task.priority,
      status: task.status,
      assignee: task.assignee?._id || "",
      description: task.description || "",
    });
    setNewNote("");
    setShowDetailDialog(true);
  };

  const handleUpdateTaskInModal = async () => {
    if (!editTaskData.title || !editTaskData.dueDate) return;
    try {
      const res = await api.patch(`/tasks/${selectedTask._id}`, { ...editTaskData, dueDate: new Date(editTaskData.dueDate) });
      setTasks((prev) => prev.map(t => t._id === selectedTask._id ? res.data : t));
      setSelectedTask(res.data);
      toast.success("Task updated successfully");
    } catch (err) { toast.error("Failed to update task"); }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setNoteLoading(true);
    try {
      const res = await api.post(`/tasks/${selectedTask._id}/notes`, { content: newNote });
      setTasks((prev) => prev.map(t => t._id === selectedTask._id ? res.data : t));
      setSelectedTask(res.data);
      setNewNote("");
      toast.success("Note added");
    } catch (err) { toast.error("Failed to add note"); }
    finally { setNoteLoading(false); }
  };

  // --- Tech Team Handlers ---
  const openNewReportModal = () => {
    setReportForm({ _id: null, date: new Date().toISOString().split('T')[0], items: [{ project: '', client: '', task: '', description: '', status: 'Completed' }] });
    setShowReportModal(true);
  };

  const openEditReportModal = (report) => {
    const safeItems = report.items && report.items.length > 0 ? report.items : [{ project: '', client: '', task: '', description: '', status: 'Completed' }];
    setReportForm({ _id: report._id, date: report.date ? report.date.split('T')[0] : '', items: safeItems });
    setShowReportModal(true);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (reportForm._id) await dispatch(updateReport({ id: reportForm._id, data: reportForm }));
    else await dispatch(addReport(reportForm));
    setShowReportModal(false);
  };

  const handleDeleteReportClick = (reportId) => {
    setConfirmModal({
      show: true,
      title: 'Delete Report',
      message: 'Are you sure you want to delete this report? This action cannot be undone.',
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, show: false }));
        await dispatch(deleteReport(reportId));
        // Success toast is handled by useEffect listener
      }
    });
  };

  const handleAddToReport = () => {
    // 1. Get today's date string for comparison
    const todayStr = new Date().toDateString();

    // 2. Find all tasks completed TODAY by the CURRENT USER
    const tasksCompletedToday = tasks.filter(t => {
      if (t.status !== 'completed') return false;
      // Check if completed by current user (either explicitly or assigned to them)
      const isCompletedByUser = t.completedBy?._id === currentUser?._id ||
        (t.assignee?._id === currentUser?._id && !t.completedBy); // Fallback if completedBy not set

      if (!isCompletedByUser) return false;

      // Check date (use completedAt if available, else updatedAt or even dueDate if forced, but completedAt is best)
      // If completedAt is missing, we might fallback to updatedAt
      const dateToUse = t.completedAt ? new Date(t.completedAt) : new Date(t.updatedAt);
      return dateToUse.toDateString() === todayStr;
    });

    if (tasksCompletedToday.length === 0) {
      toast.error("No tasks completed today found.");
      return;
    }

    // 3. Map to report items
    const newItems = tasksCompletedToday.map(t => ({
      project: t.title,
      client: '', // User didn't specify, leave empty
      task: t.title, // Also putting title here as requested/logical
      description: t.description || '',
      status: 'Completed'
    }));

    setReportForm({
      _id: null,
      date: new Date().toISOString().split('T')[0],
      items: newItems
    });
    setShowReportModal(true);
  };

  if (loading && tasks.length === 0) {
    return <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "50vh" }}><Spinner animation="border" /></div>;
  }

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Task & Team Management</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Manage tasks, queries, and daily reports
          </p>
        </div>
        <div>
          {canManageTasks && (
            <GradientButton onClick={() => setShowAddTaskDialog(true)} className="me-2">
              + New Task
            </GradientButton>
          )}
          {canSeeTechTabs && (
            <GradientButton onClick={openNewReportModal}>
              📝 Submit Report
            </GradientButton>
          )}
        </div>
      </HeaderBar>

      {error && (
        <Alert variant="danger" onClose={() => setError("")} dismissible className="mb-3">
          {error}
        </Alert>
      )}

      {/* General Search */}
      <GlassPanel className="mb-4">
        <SearchBar>
          <InputGroup style={{ maxWidth: '300px' }}>
            <InputGroup.Text>🔍</InputGroup.Text>
            <FormControl placeholder="Search tasks..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </InputGroup>
          <Form.Select style={{ maxWidth: '150px' }} value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Form.Select>
          <Form.Select style={{ maxWidth: '150px' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </Form.Select>
        </SearchBar>
      </GlassPanel>

      <GlassPanel>
        <StyledTabsContainer>
          <Tabs defaultActiveKey="my-tasks" className="mb-3">
            {/* 1. My General Tasks */}
            <Tab eventKey="my-tasks" title={<strong>My Tasks ({myOpenTasks.length})</strong>}>
              {myOpenTasks.length === 0 ? <p className="text-center text-muted py-3">No open tasks assigned to you.</p> :
                <>
                  <div className="row">
                    {getPaginatedData(myOpenTasks).map(task => (
                      <div className="col-md-4 mb-3" key={task._id}>
                        <TaskCard
                          task={task}
                          canManageTasks={canManageTasks}
                          currentUser={currentUser}
                          onToggleCompletion={toggleTaskCompletion}
                          onDelete={handleDeleteTaskClick}
                          onViewDetails={openDetailModal}
                          highlight={highlightedTaskId === task._id}
                          onAddToReport={handleAddToReport}
                          onToggleSelect={toggleSelect}
                          isSelected={isSelected(task._id)}
                        />
                      </div>
                    ))}
                  </div>
                  <PaginationControls dataset={myOpenTasks} />
                </>
              }
            </Tab>

            {/* 2. All General Tasks (Admin Only) */}
            {canManageTasks && (
              <Tab eventKey="all-tasks" title={<strong>All Open ({allOpenTasks.length})</strong>}>
                {allOpenTasks.length === 0 ? <p className="text-center text-muted py-3">No open tasks.</p> :
                  <>
                    <div className="row">
                      {getPaginatedData(allOpenTasks).map(task => (
                        <div className="col-md-4 mb-3" key={task._id}>
                          <TaskCard
                            task={task}
                            canManageTasks={canManageTasks}
                            currentUser={currentUser}
                            onToggleCompletion={toggleTaskCompletion}
                            onDelete={handleDeleteTaskClick}
                            onViewDetails={openDetailModal}
                            highlight={highlightedTaskId === task._id}
                            onAddToReport={handleAddToReport}
                          />
                        </div>
                      ))}
                    </div>
                    <PaginationControls dataset={allOpenTasks} />
                  </>
                }
              </Tab>
            )}

            {/* 3. Completed General Tasks */}
            <Tab eventKey="completed-tasks" title={<strong>Completed ({allCompletedTasks.length})</strong>}>
              {allCompletedTasks.length === 0 ? <p className="text-center text-muted py-3">No completed tasks.</p> :
                <>
                  <div className="row">
                    {getPaginatedData(allCompletedTasks).map(task => (
                      <div className="col-md-4 mb-3" key={task._id}>
                        <TaskCard
                          task={task}
                          canManageTasks={canManageTasks}
                          currentUser={currentUser}
                          onToggleCompletion={toggleTaskCompletion}
                          onDelete={handleDeleteTaskClick}
                          onViewDetails={openDetailModal}
                          isCompleted={true}
                          highlight={highlightedTaskId === task._id}
                          onAddToReport={handleAddToReport}
                          onToggleSelect={toggleSelect}
                          isSelected={isSelected(task._id)}
                        />
                      </div>
                    ))}
                  </div>
                  <PaginationControls dataset={allCompletedTasks} />
                </>
              }
            </Tab>

            {/* 4. Tech Queries (Tech Team / Admin) */}
            {canSeeTechTabs && userGroup !== ROLES.HR && (
              <Tab eventKey="tech-queries" title={<strong className="text-primary">Tech Queries</strong>}>
                <TechQueriesTab
                  activeTab={activeQueryTab}
                  setActiveTab={setActiveQueryTab}
                  queries={filteredQueries}
                  currentUser={currentUser}
                />
              </Tab>
            )}

            {/* 5. Daily Reports (Tech Team / Admin) */}
            {canSeeTechTabs && (
              <Tab eventKey="daily-reports" title={<strong className="text-primary">Daily Reports</strong>}>
                <DailyReportsTab
                  reports={reports}
                  currentUser={currentUser}
                  canManageTasks={canManageTasks}
                  openEditReportModal={openEditReportModal}
                  onDeleteReport={handleDeleteReportClick}
                />
              </Tab>
            )}
          </Tabs>
        </StyledTabsContainer>
      </GlassPanel>

      {/* --- Modals --- */}

      {/* Confirmation Modal */}
      <ConfirmationModal
        show={confirmModal.show}
        onClose={() => setConfirmModal({ ...confirmModal, show: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
      />

      {/* 1. Add Task Modal */}
      <TaskModal
        show={showAddTaskDialog}
        handleClose={() => setShowAddTaskDialog(false)}
        taskData={taskForm}
        handleChange={handleTaskFormChange}
        handleSubmit={handleAddTask}
        users={users}
        canManageTasks={canManageTasks}
        currentUser={currentUser}
      />

      {/* 2. Edit Task Modal */}
      {selectedTask && editTaskData && (
        <TaskModal
          show={showDetailDialog}
          handleClose={() => setShowDetailDialog(false)}
          isEdit={true}
          taskData={editTaskData}
          handleChange={handleEditTaskChange}
          handleSubmit={handleUpdateTaskInModal}
          handleDelete={() => handleDeleteTaskClick(selectedTask._id)}
          users={users}
          canManageTasks={canManageTasks}
          currentUser={currentUser}
          notes={selectedTask.notes}
          newNote={newNote}
          setNewNote={setNewNote}
          handleAddNote={handleAddNote}
          noteLoading={noteLoading}
        />
      )}

      {/* 3. Report Modal */}
      <ReportModal
        show={showReportModal}
        handleClose={() => setShowReportModal(false)}
        reportForm={reportForm}
        setReportForm={setReportForm}
        handleSubmit={handleReportSubmit}
        loading={reportsLoading}
        users={users}
        currentUser={currentUser}
      />

    </Page>
  );
};

export default Tasks;
