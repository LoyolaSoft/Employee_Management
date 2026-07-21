import { useEffect, useState } from 'react';
import Head from 'next/head';
import Layout from '@/components/Layout';
import api from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DatePicker } from '@/components/ui/DatePicker';
import { SideCanvas } from '@/components/ui/SideCanvas';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import {
  FolderKanban,
  Plus,
  ArrowLeft,
  Users,
  Calendar,
  Layers,
  CheckCircle,
  HelpCircle,
  Play,
  Pause,
  Square,
  Clipboard,
  Shield,
  ChevronsUpDown,
  MoveRight,
  TrendingUp,
  GripVertical,
  Clock,
  AlertCircle,
  Bug,
  BookOpen,
  Edit,
  Search
} from 'lucide-react';

interface Project {
  id: string;
  name: string;
  description: string | null;
  code: string;
  status: string;
  budget: number | null;
  startDate: string | null;
  endDate: string | null;
  projectManager: string;
  memberCount: number;
  sprintCount: number;
  createdAt: string;
}

interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal: string | null;
  startDate: string | null;
  endDate: string | null;
  status: string;
  totalTasks: number;
  completedTasks: number;
}

interface Task {
  id: string;
  taskCode: string;
  title: string;
  description: string | null;
  type: string;
  priority: string;
  status: string;
  assignee: string | null;
  assigneeId: string | null;
  reporter: string;
  projectId: string;
  sprintId: string | null;
  parentTaskId: string | null;
  dueDate: string | null;
  estimatedHours: number;
  actualHours: number;
  createdAt: string;
}

interface TaskTimerDto {
  id: string;
  taskId: string;
  taskTitle: string;
  taskCode: string;
  employeeId: string;
  startTime: string | null;
  accumulatedSeconds: number;
  isRunning: boolean;
  totalElapsedSeconds: number;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  email: string;
}

export default function Projects() {
  const dispatch = useDispatch();
  const { user: currentUser } = useSelector((state: RootState) => state.auth);
  const permissions = useSelector((state: RootState) => state.permissions);
  const isPMorAdmin = currentUser?.role === 'SuperAdmin' || currentUser?.role === 'ProjectManager';

  // Fine-grained permission booleans derived from the permissions matrix
  const roleMatrix = (permissions.matrix as any)[currentUser?.role || ''] || {};
  const canCreateTask = isPMorAdmin || roleMatrix['task:create'] === true;
  const canEditTask   = isPMorAdmin || roleMatrix['task:edit']   === true;
  const canDeleteTask = isPMorAdmin || roleMatrix['task:delete'] === true;
  const canCreateSprint = isPMorAdmin || roleMatrix['sprint:create'] === true;
  const canEditSprint   = isPMorAdmin || roleMatrix['sprint:edit']   === true;
  const canDeleteSprint = isPMorAdmin || roleMatrix['sprint:delete'] === true;

  // Compute human-readable list of what the current user can do for the badge
  const myGrantedPerms = (['task:read','task:create','task:edit','task:delete','sprint:read','sprint:create','sprint:edit','sprint:delete'] as const).filter(p =>
    isPMorAdmin || roleMatrix[p] === true
  );

  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [activeTimer, setActiveTimer] = useState<TaskTimerDto | null>(null);
  const [selectedTaskTimer, setSelectedTaskTimer] = useState<TaskTimerDto | null>(null);
  const [timerElapsed, setTimerElapsed] = useState<number>(0);
  const [timerDesc, setTimerDesc] = useState<string>('');
  const [taskTimeLogs, setTaskTimeLogs] = useState<any[]>([]);
  const [isErrorAlertOpen, setIsErrorAlertOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isStopTimerConfirmOpen, setIsStopTimerConfirmOpen] = useState(false);
  const [stoppingTaskId, setStoppingTaskId] = useState<string | null>(null);
  const [stopTimerDesc, setStopTimerDesc] = useState('');
  const [projectMembers, setProjectMembers] = useState<any[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [searchTaskQuery, setSearchTaskQuery] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);

  // View tabs
  const [detailTab, setDetailTab] = useState<'sprints' | 'board' | 'members'>('sprints');

  // Modals
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isCreateSprintOpen, setIsCreateSprintOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isEditTaskOpen, setIsEditTaskOpen] = useState(false);
  const [selectedEditTask, setSelectedEditTask] = useState<Task | null>(null);

  // Form State - Project
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCode, setPCode] = useState('');
  const [pBudget, setPBudget] = useState('');
  const [pStart, setPStart] = useState('');
  const [pEnd, setPEnd] = useState('');
  const [pManagerId, setPManagerId] = useState('');

  // Form State - Sprint
  const [sName, setSName] = useState('');
  const [sGoal, setSGoal] = useState('');
  const [sStart, setSStart] = useState('');
  const [sEnd, setSEnd] = useState('');

  // Form State - Task
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tType, setTType] = useState('Task');
  const [tPriority, setTPriority] = useState('Medium');
  const [tAssigneeId, setTAssigneeId] = useState('');
  const [tDueDate, setTDueDate] = useState('');
  const [tEstHours, setTEstHours] = useState('');
  const [tSprintId, setTSprintId] = useState('');

  // Form State - Edit Task
  const [editTTitle, setEditTTitle] = useState('');
  const [editTDesc, setEditTDesc] = useState('');
  const [editTType, setEditTType] = useState('Task');
  const [editTPriority, setEditTPriority] = useState('Medium');
  const [editTStatus, setEditTStatus] = useState('ToDo');
  const [editTAssigneeId, setEditTAssigneeId] = useState('');
  const [editTSprintId, setEditTSprintId] = useState('');
  const [editTDueDate, setEditTDueDate] = useState('');
  const [editTEstHours, setEditTEstHours] = useState('');

  // Form State - Member
  const [memberEmpId, setMemberEmpId] = useState('');
  const [memberRole, setMemberRole] = useState('Developer');

  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Drag and Drop State
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const canEdit = (canEditTask) && (isPMorAdmin || (employeeId && selectedEditTask && selectedEditTask.assigneeId === employeeId));

  // Fetch current user employee ID
  const fetchEmployeeId = async () => {
    if (!currentUser) return;
    try {
      const res = await api.get(`/employees?search=${currentUser.email}`);
      if (res.data.length > 0) {
        setEmployeeId(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchActiveTimer = async (empId: string) => {
    try {
      const res = await api.get(`/projects/tasks/active-timer?employeeId=${empId}`);
      setActiveTimer(res.data || null);
    } catch (err) {
      console.error('Failed to fetch active timer', err);
    }
  };

  const fetchSelectedTaskTimer = async (taskId: string, empId: string) => {
    try {
      const res = await api.get(`/projects/tasks/${taskId}/timer?employeeId=${empId}`);
      setSelectedTaskTimer(res.data || null);
    } catch (err) {
      console.error('Failed to fetch task timer', err);
    }
  };

  const fetchTaskTimeLogs = async (taskId: string) => {
    try {
      const res = await api.get(`/projects/tasks/${taskId}/time-logs`);
      setTaskTimeLogs(res.data || []);
    } catch (err) {
      console.error('Failed to fetch task time logs', err);
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (activeTimer && activeTimer.isRunning) {
      const calculateElapsed = () => {
        if (!activeTimer.startTime) return activeTimer.accumulatedSeconds;
        const dateStr = activeTimer.startTime.endsWith('Z') || activeTimer.startTime.includes('+')
          ? activeTimer.startTime
          : activeTimer.startTime + 'Z';
        const start = new Date(dateStr).getTime();
        const now = Date.now();
        const elapsed = activeTimer.accumulatedSeconds + Math.floor((now - start) / 1000);
        return elapsed >= 0 ? elapsed : 0;
      };
      setTimerElapsed(calculateElapsed());

      interval = setInterval(() => {
        setTimerElapsed(calculateElapsed());
      }, 1000);
    } else if (activeTimer) {
      setTimerElapsed(activeTimer.accumulatedSeconds);
    } else {
      setTimerElapsed(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeTimer]);

  useEffect(() => {
    if (employeeId) {
      fetchActiveTimer(employeeId);
    }
  }, [employeeId]);

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setIsErrorAlertOpen(true);
  };

  const refreshTaskDetails = async (taskId: string) => {
    try {
      const res = await api.get(`/projects/tasks/${taskId}`);
      setSelectedEditTask(res.data);
      fetchTaskTimeLogs(taskId);
      if (employeeId) {
        await fetchSelectedTaskTimer(taskId, employeeId);
      }
    } catch (err) {
      console.error('Failed to refresh task details', err);
    }
  };

  const handleStartTimer = async (taskId: string) => {
    if (!employeeId) return;
    try {
      await api.post(`/projects/tasks/${taskId}/timer/start`, { employeeId });
      await fetchActiveTimer(employeeId);
      if (selectedEditTask && selectedEditTask.id === taskId) {
        await refreshTaskDetails(taskId);
      }
      refreshProjectDetails();
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to start timer.');
    }
  };

  const handlePauseTimer = async (taskId: string) => {
    if (!employeeId) return;
    try {
      await api.post(`/projects/tasks/${taskId}/timer/pause`, { employeeId });
      await fetchActiveTimer(employeeId);
      if (selectedEditTask && selectedEditTask.id === taskId) {
        await refreshTaskDetails(taskId);
      }
      refreshProjectDetails();
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to pause timer.');
    }
  };

  const handleStopTimer = async (taskId: string, desc?: string) => {
    if (!employeeId) return;
    if (desc !== undefined) {
      try {
        await api.post(`/projects/tasks/${taskId}/timer/stop`, { employeeId, description: desc || "Logged via timer" });
        setActiveTimer(null);
        setSelectedTaskTimer(null);
        setTimerDesc('');
        if (selectedProject) {
          refreshProjectDetails();
        }
        if (selectedEditTask && selectedEditTask.id === taskId) {
          await refreshTaskDetails(taskId);
        }
      } catch (err: any) {
        showError(err.response?.data?.message || 'Failed to stop timer.');
      }
    } else {
      setStoppingTaskId(taskId);
      setStopTimerDesc('');
      setIsStopTimerConfirmOpen(true);
    }
  };

  const handleConfirmStopTimer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stoppingTaskId) return;
    try {
      await api.post(`/projects/tasks/${stoppingTaskId}/timer/stop`, { employeeId, description: stopTimerDesc || "Logged via timer" });
      setActiveTimer(null);
      setSelectedTaskTimer(null);
      setTimerDesc('');
      setIsStopTimerConfirmOpen(false);
      const stoppedId = stoppingTaskId;
      setStoppingTaskId(null);
      if (selectedProject) {
        await refreshProjectDetails();
      }
      if (selectedEditTask && selectedEditTask.id === stoppedId) {
        await refreshTaskDetails(stoppedId);
      }
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to stop timer.');
    }
  };

  useEffect(() => {
    fetchEmployeeId();
    fetchProjects();
    fetchEmployees();
  }, [currentUser]);

  const fetchProjectMembers = async (projectId: string) => {
    try {
      const res = await api.get(`/projects/${projectId}/members`);
      setProjectMembers(res.data || []);
    } catch (err) {
      console.error('Failed to fetch project members', err);
    }
  };

  const loadProjectDetails = async (project: Project) => {
    setSelectedProject(project);
    setLoading(true);
    try {
      const [sprintRes, taskRes] = await Promise.all([
        api.get(`/projects/${project.id}/sprints`),
        api.get(`/projects/${project.id}/tasks`),
        fetchProjectMembers(project.id)
      ]);
      setSprints(sprintRes.data);
      setTasks(taskRes.data);
      // Default select active sprint
      const active = sprintRes.data.find((s: Sprint) => s.status === 'Active');
      setSelectedSprint(active || sprintRes.data[0] || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const refreshProjectDetails = async () => {
    if (!selectedProject) return;
    try {
      const [sprintRes, taskRes] = await Promise.all([
        api.get(`/projects/${selectedProject.id}/sprints`),
        api.get(`/projects/${selectedProject.id}/tasks`)
      ]);
      setSprints(sprintRes.data);
      setTasks(taskRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/projects', {
        name: pName,
        description: pDesc || null,
        code: pCode,
        budget: parseFloat(pBudget) || null,
        startDate: pStart || null,
        endDate: pEnd || null,
        projectManagerId: pManagerId || employeeId
      });
      setIsCreateProjectOpen(false);
      setPName(''); setPDesc(''); setPCode(''); setPBudget(''); setPStart(''); setPEnd('');
      fetchProjects();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to create project.');
    }
  };

  const handleCreateSprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setFormError(null);
    try {
      await api.post(`/projects/${selectedProject.id}/sprints`, {
        name: sName,
        goal: sGoal || null,
        startDate: sStart || null,
        endDate: sEnd || null
      });
      setIsCreateSprintOpen(false);
      setSName(''); setSGoal(''); setSStart(''); setSEnd('');
      refreshProjectDetails();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to create sprint.');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setFormError(null);
    try {
      await api.post(`/projects/tasks?reporterId=${employeeId}`, {
        projectId: selectedProject.id,
        sprintId: tSprintId || null,
        title: tTitle,
        description: tDesc || null,
        type: tType,
        priority: tPriority,
        assigneeId: tAssigneeId || null,
        dueDate: tDueDate || null,
        estimatedHours: parseFloat(tEstHours) || 0
      });
      setIsCreateTaskOpen(false);
      setTTitle(''); setTDesc(''); setTType('Task'); setTPriority('Medium'); setTAssigneeId(''); setTDueDate(''); setTEstHours(''); setTSprintId('');
      refreshProjectDetails();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to create task.');
    }
  };

  const handleOpenEditTask = (task: Task) => {
    setSelectedEditTask(task);
    setEditTTitle(task.title);
    setEditTDesc(task.description || '');
    setEditTType(task.type);
    setEditTPriority(task.priority);
    setEditTStatus(task.status);
    setEditTAssigneeId(task.assigneeId || '');
    setEditTSprintId(task.sprintId || '');
    setEditTDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setEditTEstHours(task.estimatedHours ? task.estimatedHours.toString() : '0');
    if (employeeId) {
      fetchSelectedTaskTimer(task.id, employeeId);
    }
    fetchTaskTimeLogs(task.id);
    setIsEditTaskOpen(true);
  };

  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEditTask) return;
    setFormError(null);
    try {
      await api.put(`/projects/tasks/${selectedEditTask.id}`, {
        title: editTTitle,
        description: editTDesc || null,
        type: editTType,
        priority: editTPriority,
        status: editTStatus,
        assigneeId: editTAssigneeId || null,
        sprintId: editTSprintId || null,
        dueDate: editTDueDate || null,
        estimatedHours: parseFloat(editTEstHours) || 0
      });
      setIsEditTaskOpen(false);
      setSelectedEditTask(null);
      refreshProjectDetails();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to update task.');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setFormError(null);
    try {
      await api.post(`/projects/${selectedProject.id}/members`, {
        employeeId: memberEmpId,
        role: memberRole
      });
      setIsAddMemberOpen(false);
      setMemberEmpId('');
      loadProjectDetails(selectedProject);
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to add project member.');
    }
  };

  const handleMoveTask = async (taskId: string, newStatus: string, originalStatus: string) => {
    try {
      await api.patch(`/projects/tasks/${taskId}/move`, { status: newStatus });
      
      // Keep the sidebar in sync if the moved task is currently open in the sidebar
      if (selectedEditTask && selectedEditTask.id === taskId) {
        setSelectedEditTask(prev => prev ? { ...prev, status: newStatus } : null);
        setEditTStatus(newStatus);
      }
      
      refreshProjectDetails();
    } catch (err) {
      console.error(err);
      showError('Failed to update task state.');
      
      // Revert sidebar status
      if (selectedEditTask && selectedEditTask.id === taskId) {
        setSelectedEditTask(prev => prev ? { ...prev, status: originalStatus } : null);
        setEditTStatus(originalStatus);
      }
      
      refreshProjectDetails(); // Revert card position on the board
    }
  };

  const formatSeconds = (totalSeconds: number): string => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      secs.toString().padStart(2, '0')
    ].join(':');
  };

  const getPriorityBadgeClass = (prio: string) => {
    switch (prio) {
      case 'High': return 'bg-red-500/10 text-red-500 border border-red-500/20';
      case 'Medium': return 'bg-amber-500/10 text-amber-500 border border-amber-500/20';
      default: return 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20';
    }
  };

  const getPriorityIcon = (prio: string) => {
    switch (prio) {
      case 'High': return <AlertCircle className="h-3 w-3" />;
      case 'Medium': return <ChevronsUpDown className="h-3 w-3" />;
      default: return <MoveRight className="h-3 w-3" />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Bug': return <Bug className="h-3.5 w-3.5 text-red-400" />;
      case 'Story': return <BookOpen className="h-3.5 w-3.5 text-emerald-400" />;
      default: return <CheckCircle className="h-3.5 w-3.5 text-blue-400" />;
    }
  };

  // --- Drag and Drop Handlers ---
  const handleDragStart = (e: React.DragEvent, task: Task) => {
    setDraggedTask(task);
    setIsDragging(true);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
    // Add a slight delay so the browser captures the element before we style it
    setTimeout(() => {
      const el = document.getElementById(`task-card-${task.id}`);
      if (el) el.classList.add('kanban-card-dragging');
    }, 0);
  };

  const handleDragEnd = () => {
    if (draggedTask) {
      const el = document.getElementById(`task-card-${draggedTask.id}`);
      if (el) el.classList.remove('kanban-card-dragging');
    }
    setDraggedTask(null);
    setDragOverColumn(null);
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent, colStatus: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colStatus) {
      setDragOverColumn(colStatus);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only clear if we're leaving the column (not entering a child)
    const relatedTarget = e.relatedTarget as HTMLElement;
    if (!e.currentTarget.contains(relatedTarget)) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, colStatus: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (draggedTask && draggedTask.status !== colStatus) {
      const originalStatus = draggedTask.status;
      // Optimistic UI update
      setTasks(prev => prev.map(t => t.id === draggedTask.id ? { ...t, status: colStatus } : t));
      
      // Optimistic sidebar update
      if (selectedEditTask && selectedEditTask.id === draggedTask.id) {
        setSelectedEditTask(prev => prev ? { ...prev, status: colStatus } : null);
        setEditTStatus(colStatus);
      }
      
      await handleMoveTask(draggedTask.id, colStatus, originalStatus);
    }
    setDraggedTask(null);
    setIsDragging(false);
  };

  // Combine official project members and employees with tasks in this project
  const combinedMembers = (() => {
    const memberMap = new Map<string, any>();

    // 1. Add official project members
    projectMembers.forEach(m => {
      memberMap.set(m.employeeId, {
        employeeId: m.employeeId,
        employeeCode: m.employeeCode,
        firstName: m.firstName,
        lastName: m.lastName,
        email: m.email,
        role: m.role
      });
    });

    // 2. Add employees with assigned tasks in this project
    tasks.forEach(t => {
      if (t.assigneeId && !memberMap.has(t.assigneeId)) {
        const emp = employees.find(e => e.id === t.assigneeId);
        if (emp) {
          memberMap.set(t.assigneeId, {
            employeeId: emp.id,
            employeeCode: emp.employeeCode,
            firstName: emp.firstName,
            lastName: emp.lastName,
            email: emp.email,
            role: 'Developer' // Default role
          });
        }
      }
    });

    return Array.from(memberMap.values());
  })();

  // KPI Calculations
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalEstHours = tasks.reduce((sum, t) => sum + (t.estimatedHours || 0), 0);
  const totalActHours = tasks.reduce((sum, t) => sum + (t.actualHours || 0), 0);
  const hoursPercentage = totalEstHours > 0 ? Math.min(Math.round((totalActHours / totalEstHours) * 100), 100) : 0;

  return (
    <Layout title={selectedProject ? `Project: ${selectedProject.name}` : 'Projects Workspace'}>
      <Head>
        <title>{selectedProject ? selectedProject.name : 'Projects'} | Workforce Portal</title>
      </Head>

      {/* VIEW 1: PROJECTS GRID (IF NO PROJECT SELECTED) */}
      {!selectedProject ? (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold font-outfit tracking-tight">Active Deliverables</h1>
              <p className="text-sm text-muted-foreground mt-0.5">Select a project below to manage its backlog, sprints, and tasks.</p>
            </div>
            {isPMorAdmin && (
              <Button onClick={() => setIsCreateProjectOpen(true)} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                New Project
              </Button>
            )}
          </div>

          {/* Global Workspace KPI Dashboard */}
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4 mb-8">
            {/* Card 1: Active Deliverables */}
            <Card className="bg-gradient-to-br from-primary/5 via-card to-card border-primary/10 shadow-sm relative overflow-hidden">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Active Deliverables</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold font-outfit">
                      {projects.filter(p => p.status === 'Active').length}
                    </span>
                    <span className="text-xxs text-muted-foreground">/ {projects.length} projects</span>
                  </div>
                  <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all duration-500" 
                      style={{ width: `${projects.length > 0 ? (projects.filter(p => p.status === 'Active').length / projects.length) * 100 : 0}%` }} 
                    />
                  </div>
                </div>
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <FolderKanban className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Sprint Coverage */}
            <Card className="bg-gradient-to-br from-indigo-500/5 via-card to-card border-indigo-500/10 shadow-sm relative overflow-hidden">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Sprint Coverage</span>
                  <div className="text-2xl font-bold font-outfit">
                    {projects.reduce((sum, p) => sum + (p.sprintCount || 0), 0)} Sprints
                  </div>
                  <div className="text-xxs text-muted-foreground mt-1">
                    Across all projects in system
                  </div>
                </div>
                <div className="h-10 w-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500 shrink-0">
                  <Layers className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Total Assignments */}
            <Card className="bg-gradient-to-br from-purple-500/5 via-card to-card border-purple-500/10 shadow-sm relative overflow-hidden">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Total Assignments</span>
                  <div className="text-2xl font-bold font-outfit">
                    {projects.reduce((sum, p) => sum + (p.memberCount || 0), 0)} Members
                  </div>
                  <div className="text-xxs text-muted-foreground mt-1">
                    Active team engagements
                  </div>
                </div>
                <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500 shrink-0">
                  <Users className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 4: Timeline Alerts */}
            <Card className="bg-gradient-to-br from-amber-500/5 via-card to-card border-amber-500/10 shadow-sm relative overflow-hidden">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Timeline Alerts</span>
                  <div className="text-2xl font-bold font-outfit">
                    {projects.filter(p => p.endDate && new Date(p.endDate) < new Date() && p.status !== 'Completed').length} Overdue
                  </div>
                  <div className="text-xxs text-muted-foreground mt-1">
                    Projects exceeding target date
                  </div>
                </div>
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                  <AlertCircle className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {loading ? (
            <div className="flex h-[40vh] items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map(p => (
                <Card
                  key={p.id}
                  onClick={() => loadProjectDetails(p)}
                  className="cursor-pointer transition-all-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lg"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-primary bg-primary/10 rounded px-2 py-0.5">{p.code}</span>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.status === 'Active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-500/10 text-slate-500'
                      }`}>
                        {p.status}
                      </span>
                    </div>
                    <CardTitle className="text-lg mt-3">{p.name}</CardTitle>
                    <CardDescription className="line-clamp-2 mt-1">{p.description || 'No project description added.'}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {p.memberCount} members
                    </span>
                    <span className="flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5" />
                      {p.sprintCount} sprints
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        /* VIEW 2: PROJECT WORKSPACE DETAIL VIEW */
        <div className="space-y-6">
          
          {/* Header & Navigation */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border">
            <div className="flex items-center gap-4">
              <Button onClick={() => setSelectedProject(null)} variant="outline" size="icon" className="h-9 w-9">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold font-outfit tracking-tight flex items-center gap-2">
                  <span className="font-mono text-primary bg-primary/10 rounded px-2 py-0.5 text-sm">{selectedProject.code}</span>
                  {selectedProject.name}
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">Manager: {selectedProject.projectManager}</p>
                {/* Permissions access badge */}
                {myGrantedPerms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <Shield className="h-3 w-3 text-primary shrink-0" />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Your access:</span>
                    {myGrantedPerms.slice(0, 4).map(p => (
                      <span key={p} className="text-[10px] font-semibold bg-primary/10 text-primary rounded px-1.5 py-0.5 border border-primary/15">
                        {p.replace(':', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                      </span>
                    ))}
                    {myGrantedPerms.length > 4 && (
                      <span className="text-[10px] text-muted-foreground font-semibold">+{myGrantedPerms.length - 4} more</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Tab switchers */}
            <div className="flex items-center gap-1 border border-border bg-muted/40 p-0.5 rounded-lg">
              <button
                onClick={() => setDetailTab('sprints')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all-300 ${
                  detailTab === 'sprints' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Sprints
              </button>
              <button
                onClick={() => setDetailTab('board')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all-300 ${
                  detailTab === 'board' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Kanban Board
              </button>
              <button
                onClick={() => setDetailTab('members')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all-300 ${
                  detailTab === 'members' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Team Members
              </button>
            </div>
          </div>

          {/* Dashboard removed from task view */}

          {/* TAB 1: SPRINTS & BACKLOG */}
          {detailTab === 'sprints' && (
            <div className="w-full space-y-4">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Left: Sprint Dropdown Selection + New Sprint button */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-primary/5 border border-primary/10 rounded-md">
                    <span className="text-xxs font-bold text-primary uppercase tracking-wider">Sprint</span>
                  </div>
                  <select
                    value={selectedSprint?.id || ''}
                    onChange={e => setSelectedSprint(sprints.find(s => s.id === e.target.value) || null)}
                    className="h-8 rounded-md border border-input bg-card pl-2.5 pr-8 text-xs font-bold text-foreground outline-none focus:ring-1 focus:ring-primary/50 cursor-pointer min-w-[160px]"
                  >
                    <option value="">[Project Backlog]</option>
                    {sprints.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.status})</option>
                    ))}
                  </select>
                  {canCreateSprint && (
                    <Button onClick={() => setIsCreateSprintOpen(true)} size="sm" className="h-8 px-2.5 flex items-center gap-1" variant="outline">
                      <Plus className="h-3 w-3" />
                      New Sprint
                    </Button>
                  )}
                </div>

                {/* Right: Search Tasks + New Task button */}
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search tasks..."
                      value={searchTaskQuery}
                      onChange={(e) => setSearchTaskQuery(e.target.value)}
                      className="h-8 w-[150px] sm:w-[200px] pl-8 pr-3 text-xs rounded-md border border-input bg-card placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                    />
                  </div>
                  {canCreateTask && (
                    <Button onClick={() => setIsCreateTaskOpen(true)} size="sm" className="h-8 px-2.5 flex items-center gap-1">
                      <Plus className="h-3 w-3" />
                      New Task
                    </Button>
                  )}
                </div>
              </div>

                <Card>
                  <CardContent className="p-0 overflow-hidden flex flex-col max-h-[600px]">
                    <div className="overflow-x-auto overflow-y-auto custom-scrollbar">
                      <table className="w-full text-left border-collapse relative">
                        <thead className="sticky top-0 z-10">
                          <tr className="border-b border-border bg-muted/90 backdrop-blur text-xs font-semibold text-muted-foreground uppercase tracking-wider shadow-sm">
                          <th className="px-6 py-3.5">Code</th>
                          <th className="px-6 py-3.5">Title</th>
                          <th className="px-6 py-3.5">Type</th>
                          <th className="px-6 py-3.5">Priority</th>
                          <th className="px-6 py-3.5">Assignee</th>
                          <th className="px-6 py-3.5">Status</th>
                          <th className="px-6 py-3.5 text-right">Timer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border text-xs">
                        {tasks
                          .filter(t => t.sprintId === (selectedSprint?.id || null))
                          .filter(t => !searchTaskQuery || t.title.toLowerCase().includes(searchTaskQuery.toLowerCase()) || t.taskCode.toLowerCase().includes(searchTaskQuery.toLowerCase()))
                          .length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">
                              No tasks found.
                            </td>
                          </tr>
                        ) : (
                          tasks
                            .filter(t => t.sprintId === (selectedSprint?.id || null))
                            .filter(t => !searchTaskQuery || t.title.toLowerCase().includes(searchTaskQuery.toLowerCase()) || t.taskCode.toLowerCase().includes(searchTaskQuery.toLowerCase()))
                            .map(t => (
                              <tr
                                key={t.id}
                                className="hover:bg-muted/10 cursor-pointer transition-colors"
                                onDoubleClick={() => handleOpenEditTask(t)}
                                title="Double click to edit task"
                              >
                                <td className="px-6 py-3.5 font-mono font-semibold text-primary">{t.taskCode}</td>
                                <td className="px-6 py-3.5 font-semibold text-foreground" title={t.description || ''}>{t.title}</td>
                                <td className="px-6 py-3.5">{t.type}</td>
                                <td className="px-6 py-3.5">
                                  <span className={`rounded px-1.5 py-0.5 text-xxs font-bold ${getPriorityBadgeClass(t.priority)}`}>
                                    {t.priority}
                                  </span>
                                </td>
                                <td className="px-6 py-3.5 text-muted-foreground">{t.assignee || 'Unassigned'}</td>
                                <td className="px-6 py-3.5">
                                  <span className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded px-1.5 py-0.5 text-xxs font-semibold">
                                    {t.status}
                                  </span>
                                </td>
                                <td className="px-6 py-3.5 text-right">
                                  {employeeId && (
                                    <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                                      {activeTimer && activeTimer.taskId === t.id ? (
                                        <>
                                          <button
                                            onClick={() => {
                                              if (activeTimer.isRunning) {
                                                handlePauseTimer(t.id);
                                              } else {
                                                handleStartTimer(t.id);
                                              }
                                            }}
                                            className="h-7 w-7 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                                            title={activeTimer.isRunning ? "Pause Timer" : "Start Timer"}
                                          >
                                            {activeTimer.isRunning ? (
                                              <Pause className="h-3.5 w-3.5 text-amber-500 fill-amber-500 animate-pulse" />
                                            ) : (
                                              <Play className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500" />
                                            )}
                                          </button>
                                          <button
                                            onClick={() => handleStopTimer(t.id)}
                                            className="h-7 w-7 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                                            title="Stop & Log Time"
                                          >
                                            <Square className="h-3 w-3 text-red-500 fill-red-500" />
                                          </button>
                                        </>
                                      ) : (
                                        t.assigneeId === employeeId && (
                                          <button
                                            onClick={() => handleStartTimer(t.id)}
                                            className="h-7 w-7 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                                            title="Start Timer"
                                          >
                                            <Play className="h-3.5 w-3.5 text-muted-foreground hover:text-emerald-500" />
                                          </button>
                                        )
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                    </div>
                  </CardContent>
                </Card>
            </div>
          )}

          {/* TAB 2: KANBAN BOARD */}
          {detailTab === 'board' && (
            <div className="space-y-5">
              
              {/* Sprint selector - Premium */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/5 border border-primary/15 rounded-lg">
                    <Layers className="h-4 w-4 text-primary" />
                    <span className="text-xs font-bold text-primary uppercase tracking-wider">Active Sprint</span>
                  </div>
                  <select
                    value={selectedSprint?.id || ''}
                    onChange={e => setSelectedSprint(sprints.find(s => s.id === e.target.value) || null)}
                    className="h-10 rounded-lg border border-input bg-card px-4 pr-8 text-sm font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all-300 cursor-pointer"
                  >
                    {sprints.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.status})</option>
                    ))}
                  </select>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <GripVertical className="h-3.5 w-3.5" />
                  <span>Drag cards to move between columns</span>
                </div>
              </div>

              {/* Kanban Column Grid */}
              <div className="grid gap-5 md:grid-cols-5 items-start kanban-board">
                
                {(['ToDo', 'InProgress', 'Review', 'Testing', 'Done'] as const).map(colStatus => {
                  const colTasks = tasks.filter(t => 
                    t.sprintId === (selectedSprint?.id || null) && 
                    (t.status === colStatus || (colStatus === 'ToDo' && t.status === 'Backlog'))
                  );
                  const displayNames: Record<string, string> = {
                    ToDo: 'To Do',
                    InProgress: 'In Progress',
                    Review: 'In Review',
                    Testing: 'Testing',
                    Done: 'Completed'
                  };
                  const columnConfig: Record<string, { gradient: string; accent: string; icon: JSX.Element; dotColor: string }> = {
                    ToDo: {
                      gradient: 'from-slate-500/10 to-transparent',
                      accent: 'bg-slate-400',
                      icon: <Clipboard className="h-4 w-4 text-slate-500" />,
                      dotColor: 'bg-slate-400'
                    },
                    InProgress: {
                      gradient: 'from-indigo-500/10 to-transparent',
                      accent: 'bg-indigo-500',
                      icon: <Play className="h-4 w-4 text-indigo-500" />,
                      dotColor: 'bg-indigo-500'
                    },
                    Review: {
                      gradient: 'from-amber-500/10 to-transparent',
                      accent: 'bg-amber-500',
                      icon: <HelpCircle className="h-4 w-4 text-amber-500" />,
                      dotColor: 'bg-amber-500'
                    },
                    Testing: {
                      gradient: 'from-purple-500/10 to-transparent',
                      accent: 'bg-purple-500',
                      icon: <Shield className="h-4 w-4 text-purple-500" />,
                      dotColor: 'bg-purple-500'
                    },
                    Done: {
                      gradient: 'from-emerald-500/10 to-transparent',
                      accent: 'bg-emerald-500',
                      icon: <CheckCircle className="h-4 w-4 text-emerald-500" />,
                      dotColor: 'bg-emerald-500'
                    }
                  };
                  const config = columnConfig[colStatus];
                  const isOver = dragOverColumn === colStatus;

                  return (
                    <div
                      key={colStatus}
                      onDragOver={(e) => handleDragOver(e, colStatus)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, colStatus)}
                      className={`kanban-column rounded-xl border-2 min-h-[520px] flex flex-col transition-all duration-300 ${
                        isOver
                          ? 'border-primary/50 bg-primary/5 shadow-lg shadow-primary/10 scale-[1.02]'
                          : 'border-border/60 bg-card/50 hover:border-border'
                      }`}
                    >
                      {/* Column Header */}
                      <div className={`p-4 pb-3 bg-gradient-to-b ${config.gradient} rounded-t-xl border-b border-border/30`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`h-2 w-2 rounded-full ${config.dotColor} animate-pulse`} style={{ animationDuration: '3s' }} />
                            <span className="font-bold text-sm text-foreground">{displayNames[colStatus]}</span>
                          </div>
                          <span className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-bold ${isOver ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'} transition-all-300`}>
                            {colTasks.length}
                          </span>
                        </div>
                      </div>

                      {/* Column Body - Drop Zone */}
                      <div className={`flex-1 p-3 space-y-3 overflow-y-auto max-h-[600px] kanban-column-body ${
                        isOver ? 'kanban-drop-active' : ''
                      }`}>
                        {colTasks.length === 0 ? (
                          <div className={`flex flex-col items-center justify-center py-16 rounded-lg border-2 border-dashed transition-all-300 ${
                            isOver ? 'border-primary/40 bg-primary/5' : 'border-border/40'
                          }`}>
                            <div className="text-muted-foreground/40 mb-2">
                              {config.icon}
                            </div>
                            <span className="text-xs text-muted-foreground/40 font-medium">No items</span>
                            {isOver && <span className="text-xs text-primary font-semibold mt-1 animate-pulse">Drop here</span>}
                          </div>
                        ) : (
                          colTasks.map(t => (
                            <div
                              key={t.id}
                              id={`task-card-${t.id}`}
                              draggable
                              onDragStart={(e) => handleDragStart(e, t)}
                              onDragEnd={handleDragEnd}
                              onDoubleClick={() => handleOpenEditTask(t)}
                              title="Double click to edit task"
                              className={`kanban-card group rounded-lg border bg-card p-4 cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
                                draggedTask?.id === t.id ? 'opacity-40 scale-95 border-primary/30' : 'border-border/50 shadow-sm'
                              }`}
                            >
                              {/* Card Top: Code + Priority */}
                              <div className="flex items-center justify-between mb-2.5">
                                <div className="flex items-center gap-1.5">
                                  {getTypeIcon(t.type)}
                                  <span className="font-mono text-xs font-bold text-primary">{t.taskCode}</span>
                                </div>
                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getPriorityBadgeClass(t.priority)}`}>
                                  {getPriorityIcon(t.priority)}
                                  {t.priority}
                                </span>
                              </div>

                              {/* Card Title */}
                              <h4 className="text-sm font-semibold text-foreground leading-snug line-clamp-2 mb-3" title={t.description || ''}>
                                {t.title}
                              </h4>

                              {/* Card Footer: Assignee + Meta */}
                              <div className="flex items-center justify-between pt-3 border-t border-border/30">
                                <div className="flex items-center gap-2">
                                  {t.assignee ? (
                                    <>
                                      <div className="h-6 w-6 rounded-full bg-gradient-to-br from-primary/80 to-indigo-400 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
                                        {t.assignee.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                      </div>
                                      <span className="text-xs font-medium text-foreground">{t.assignee}</span>
                                    </>
                                  ) : (
                                    <span className="text-xs text-muted-foreground/60 italic">Unassigned</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {employeeId && (
                                    <>
                                      {activeTimer && activeTimer.taskId === t.id ? (
                                        <div className="flex items-center gap-1">
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (activeTimer.isRunning) {
                                                handlePauseTimer(t.id);
                                              } else {
                                                handleStartTimer(t.id);
                                              }
                                            }}
                                            className="h-6 w-6 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                                            title={activeTimer.isRunning ? "Pause Timer" : "Start Timer"}
                                          >
                                            {activeTimer.isRunning ? (
                                              <Pause className="h-3.5 w-3.5 text-amber-500 fill-amber-500 animate-pulse" />
                                            ) : (
                                              <Play className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500" />
                                            )}
                                          </button>
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleStopTimer(t.id);
                                            }}
                                            className="h-6 w-6 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                                            title="Stop & Log Time"
                                          >
                                            <Square className="h-3 w-3 text-red-500 fill-red-500" />
                                          </button>
                                        </div>
                                      ) : (
                                        t.assigneeId === employeeId && (
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleStartTimer(t.id);
                                            }}
                                            className="h-6 w-6 rounded-full hover:bg-muted opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-200"
                                            title="Start Timer"
                                          >
                                            <Play className="h-3.5 w-3.5 text-muted-foreground hover:text-emerald-500" />
                                          </button>
                                        )
                                      )}
                                    </>
                                  )}
                                  <GripVertical className="h-4 w-4 text-muted-foreground/30 group-hover:text-muted-foreground/70 transition-colors" />
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                        {/* Drop indicator at bottom when dragging */}
                        {isOver && colTasks.length > 0 && (
                          <div className="h-1.5 rounded-full bg-primary/50 animate-pulse mx-2" />
                        )}
                      </div>
                    </div>
                  );
                })}

              </div>

            </div>
          )}

          {/* TAB 3: MEMBERS */}
          {detailTab === 'members' && (
            <div className="max-w-3xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Project Team Members</h3>
                {isPMorAdmin && (
                  <Button onClick={() => setIsAddMemberOpen(true)} size="sm" className="h-8 px-2 flex items-center gap-1">
                    <Plus className="h-3 w-3" />
                    Add Member
                  </Button>
                )}
              </div>

              {/* Members List */}
              <Card>
                <CardContent className="p-0">
                  {/* Wait, the endpoint to fetch member details of a project has to be fetched.
                      For simplicity, we can list employees and filter/match project members.
                      Let's check if project entity has project members details. We got members count,
                      but let's query the members inside the details.
                      Since we have a database of employees, let's see how project members are linked.
                      We will mock this list using all employees who are marked as project members.
                  */}
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        <th className="px-6 py-4">Code</th>
                        <th className="px-6 py-4">Name</th>
                        <th className="px-6 py-4">System Email</th>
                        <th className="px-6 py-4">Project Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-sm">
                      {combinedMembers.map((m) => (
                        <tr key={m.employeeId} className="hover:bg-muted/10">
                          <td className="px-6 py-4 font-mono text-primary font-semibold">{m.employeeCode}</td>
                          <td className="px-6 py-4 font-semibold">{m.firstName} {m.lastName}</td>
                          <td className="px-6 py-4 text-muted-foreground">{m.email}</td>
                          <td className="px-6 py-4">
                            <span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-xs font-semibold">
                              {m.role}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {combinedMembers.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-xs text-muted-foreground">
                            No team members assigned to this project yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          )}

        </div>
      )}

      {/* CREATE PROJECT SIDE CANVAS */}
      <SideCanvas
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        title="Create New Project"
        subtitle="Fill in the details to set up a new project workspace"
        footer={
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsCreateProjectOpen(false)}>Cancel</Button>
            <Button type="submit" form="form-create-project">Create Project</Button>
          </div>
        }
      >
        {formError && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400">
            {formError}
          </div>
        )}
        <form id="form-create-project" onSubmit={handleCreateProject} className="space-y-5">
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-1">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Code (e.g. ZHS)</label>
              <Input required value={pCode} onChange={e => setPCode(e.target.value.toUpperCase())} placeholder="ZHS" />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Project Name</label>
              <Input required value={pName} onChange={e => setPName(e.target.value)} placeholder="Zoho Sprints Integration" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Description</label>
            <textarea
              value={pDesc}
              onChange={e => setPDesc(e.target.value)}
              placeholder="Project goals and specifications..."
              rows={4}
              className="mt-1 w-full rounded-md border border-input bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Start Date</label>
              <DatePicker value={pStart} onChange={e => setPStart(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">End Date</label>
              <DatePicker value={pEnd} onChange={e => setPEnd(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Project Manager</label>
              <select
                value={pManagerId}
                onChange={e => setPManagerId(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select manager...</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Budget ($)</label>
              <Input type="number" value={pBudget} onChange={e => setPBudget(e.target.value)} placeholder="10000" />
            </div>
          </div>
        </form>
      </SideCanvas>

      {/* CREATE SPRINT SIDE CANVAS */}
      <SideCanvas
        isOpen={isCreateSprintOpen}
        onClose={() => setIsCreateSprintOpen(false)}
        title="Create New Sprint"
        subtitle={`Sprint for ${selectedProject?.name || 'project'}`}
        footer={
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsCreateSprintOpen(false)}>Cancel</Button>
            <Button type="submit" form="form-create-sprint">Create Sprint</Button>
          </div>
        }
      >
        {formError && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400">
            {formError}
          </div>
        )}
        <form id="form-create-sprint" onSubmit={handleCreateSprint} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sprint Name (e.g. Sprint 1)</label>
            <Input required value={sName} onChange={e => setSName(e.target.value)} placeholder="Sprint 1" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sprint Goal</label>
            <textarea
              value={sGoal}
              onChange={e => setSGoal(e.target.value)}
              placeholder="Goal of this sprint session..."
              rows={4}
              className="mt-1 w-full rounded-md border border-input bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Start Date</label>
              <DatePicker value={sStart} onChange={e => setSStart(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">End Date</label>
              <DatePicker value={sEnd} onChange={e => setSEnd(e.target.value)} />
            </div>
          </div>
        </form>
      </SideCanvas>

      {/* CREATE TASK SIDE CANVAS */}
      <SideCanvas
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        title="Create New Task"
        subtitle={selectedProject?.name}
        footer={
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsCreateTaskOpen(false)}>Cancel</Button>
            <Button type="submit" form="form-create-task">Create Task</Button>
          </div>
        }
      >
        {formError && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400">
            {formError}
          </div>
        )}
        <form id="form-create-task" onSubmit={handleCreateTask} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Task Title</label>
            <Input required value={tTitle} onChange={e => setTTitle(e.target.value)} placeholder="Implement OAuth endpoints" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Task Description</label>
            <textarea
              value={tDesc}
              onChange={e => setTDesc(e.target.value)}
              placeholder="Technical specs..."
              rows={4}
              className="mt-1 w-full rounded-md border border-input bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</label>
              <select
                value={tType}
                onChange={e => setTType(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="Task">Task</option>
                <option value="Bug">Bug</option>
                <option value="Story">Story</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Priority</label>
              <select
                value={tPriority}
                onChange={e => setTPriority(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sprint</label>
              <select
                value={tSprintId}
                onChange={e => setTSprintId(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Backlog (No Sprint)</option>
                {sprints.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Assignee</label>
              <select
                value={tAssigneeId}
                onChange={e => setTAssigneeId(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Unassigned</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Est. Hours</label>
              <Input type="number" step="0.5" value={tEstHours} onChange={e => setTEstHours(e.target.value)} placeholder="4" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Due Date</label>
            <DatePicker value={tDueDate} onChange={e => setTDueDate(e.target.value)} />
          </div>
        </form>
      </SideCanvas>

      {/* ADD MEMBER SIDE CANVAS */}
      <SideCanvas
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        title="Add Team Member"
        subtitle={selectedProject?.name}
        footer={
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsAddMemberOpen(false)}>Cancel</Button>
            <Button type="submit" form="form-add-member">Add Member</Button>
          </div>
        }
      >
        {formError && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400">
            {formError}
          </div>
        )}
        <form id="form-add-member" onSubmit={handleAddMember} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Employee</label>
            <select
              required
              value={memberEmpId}
              onChange={e => setMemberEmpId(e.target.value)}
              className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select employee...</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeCode})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Project Role</label>
            <select
              value={memberRole}
              onChange={e => setMemberRole(e.target.value)}
              className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="Developer">Developer</option>
              <option value="QA">QA Analyst</option>
              <option value="Designer">Designer</option>
            </select>
          </div>
        </form>
      </SideCanvas>

      {/* EDIT TASK SIDE CANVAS */}
      <SideCanvas
        isOpen={isEditTaskOpen}
        onClose={() => setIsEditTaskOpen(false)}
        title={selectedEditTask?.title || 'Task Details'}
        subtitle={selectedEditTask ? `${selectedEditTask.taskCode} · ${selectedProject?.name}` : undefined}
        width="max-w-2xl"
        footer={
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              {canEdit ? 'You can edit this task' : 'View only — contact your manager to modify'}
            </span>
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setIsEditTaskOpen(false)}>
                {canEdit ? 'Cancel' : 'Close'}
              </Button>
              {canEdit && <Button type="submit" form="form-edit-task">Save Changes</Button>}
            </div>
          </div>
        }
      >
        {formError && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400">
            {formError}
          </div>
        )}
        <form id="form-edit-task" onSubmit={handleEditTask} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Task Title</label>
            <Input required value={editTTitle} onChange={e => setEditTTitle(e.target.value)} disabled={!canEdit} placeholder="Task title" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Task Description</label>
            <textarea
              value={editTDesc}
              onChange={e => setEditTDesc(e.target.value)}
              disabled={!canEdit}
              placeholder="Technical specs..."
              className="mt-1 w-full rounded-md border border-input bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</label>
              <select
                value={editTType}
                onChange={e => setEditTType(e.target.value)}
                disabled={!canEdit}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <option value="Task">Task</option>
                <option value="Bug">Bug</option>
                <option value="Story">Story</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Priority</label>
              <select
                value={editTPriority}
                onChange={e => setEditTPriority(e.target.value)}
                disabled={!canEdit}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <option value="Highest">Highest</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
                <option value="Lowest">Lowest</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</label>
              <select
                value={editTStatus}
                onChange={e => setEditTStatus(e.target.value)}
                disabled={!canEdit}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <option value="Backlog">Backlog</option>
                <option value="ToDo">To Do</option>
                <option value="InProgress">In Progress</option>
                <option value="Review">In Review</option>
                <option value="Testing">Testing</option>
                <option value="Done">Completed</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Assignee</label>
              <select
                value={editTAssigneeId}
                onChange={e => setEditTAssigneeId(e.target.value)}
                disabled={!isPMorAdmin}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <option value="">Unassigned</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                ))}
              </select>
              {!isPMorAdmin && <span className="text-[10px] text-muted-foreground mt-1 block">Only managers can reassign tasks</span>}
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sprint</label>
              <select
                value={editTSprintId}
                onChange={e => setEditTSprintId(e.target.value)}
                disabled={!isPMorAdmin}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <option value="">Backlog (No Sprint)</option>
                {sprints.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Est. Hours</label>
              <Input type="number" step="0.5" value={editTEstHours} onChange={e => setEditTEstHours(e.target.value)} disabled={!isPMorAdmin} placeholder="4" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Due Date</label>
              <DatePicker value={editTDueDate} onChange={e => setEditTDueDate(e.target.value)} disabled={!isPMorAdmin} />
            </div>
          </div>

          {/* TIME TRACKING SECTION */}
          {selectedEditTask && (
            <div className="border-t border-border/60 pt-4 mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                Time Tracking & Logs
              </h3>
              
              <div className="bg-muted/40 rounded-xl p-4 border border-border/40">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide">
                      Actual vs Estimated
                    </div>
                    <div className="text-sm font-bold text-foreground mt-1 flex items-center gap-2">
                      <span className="text-primary font-mono">{selectedEditTask.actualHours.toFixed(2)}h</span>
                      <span className="text-muted-foreground/45">/</span>
                      <span className="text-muted-foreground font-mono">{selectedEditTask.estimatedHours.toFixed(2)}h</span>
                    </div>
                  </div>

                  {employeeId && (selectedEditTask.assigneeId === employeeId || (activeTimer && activeTimer.taskId === selectedEditTask.id)) && (
                    <div className="flex flex-col items-center sm:items-end gap-2 w-full sm:w-auto">
                      {/* Timer Display */}
                      {selectedTaskTimer ? (
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-[10px] text-muted-foreground block font-semibold uppercase">
                              {selectedTaskTimer.isRunning ? 'Ticking...' : 'Paused'}
                            </span>
                            <span className="font-mono font-bold text-lg tracking-tight text-foreground">
                              {formatSeconds(
                                selectedTaskTimer.isRunning
                                  ? (activeTimer?.taskId === selectedEditTask.id ? timerElapsed : selectedTaskTimer.totalElapsedSeconds)
                                  : selectedTaskTimer.accumulatedSeconds
                              )}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {selectedTaskTimer.isRunning ? (
                              <Button
                                type="button"
                                onClick={() => handlePauseTimer(selectedEditTask.id)}
                                size="sm"
                                variant="outline"
                                className="h-8 w-8 p-0 rounded-full hover:bg-muted"
                              >
                                <Pause className="h-4 w-4 text-amber-500 fill-amber-500" />
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                onClick={() => handleStartTimer(selectedEditTask.id)}
                                size="sm"
                                variant="outline"
                                className="h-8 w-8 p-0 rounded-full hover:bg-muted"
                              >
                                <Play className="h-4 w-4 text-emerald-500 fill-emerald-500" />
                              </Button>
                            )}
                            <Button
                              type="button"
                              onClick={() => handleStopTimer(selectedEditTask.id, timerDesc)}
                              size="sm"
                              variant="destructive"
                              className="h-8 w-8 p-0 rounded-full bg-red-500 hover:bg-red-600 text-white"
                            >
                              <Square className="h-3 w-3 fill-white text-white" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => handleStartTimer(selectedEditTask.id)}
                          className="flex items-center gap-2 h-9 px-4 rounded-lg bg-primary hover:bg-primary/95 text-white"
                        >
                          <Play className="h-4 w-4 fill-white text-white" />
                          Start Task Timer
                        </Button>
                      )}
                      
                      {/* Optional Note input for stopping the timer */}
                      {selectedTaskTimer && (
                        <input
                          type="text"
                          value={timerDesc}
                          onChange={e => setTimerDesc(e.target.value)}
                          placeholder="Log description (optional)"
                          className="w-full sm:w-56 h-8 text-xs bg-background border border-input rounded-md px-2.5 outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/50 text-foreground"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Logged Hours History */}
              <div className="mt-4 space-y-2">
                <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                  Logged Hours History
                </div>
                {taskTimeLogs.length > 0 ? (
                  <div className="max-h-40 overflow-y-auto border border-border/40 rounded-xl divide-y divide-border/20 bg-background/50">
                    {taskTimeLogs.map((log: any) => (
                      <div key={log.id} className="p-3 flex items-center justify-between gap-4 text-xs">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-foreground">{log.employeeName}</span>
                          <span className="text-[10px] text-muted-foreground">{log.description || 'No description'}</span>
                        </div>
                        <div className="text-right flex flex-col gap-0.5">
                          <span className="font-mono font-bold text-primary">{log.hours.toFixed(2)}h</span>
                          <span className="text-[9px] text-muted-foreground">
                            {new Date(log.date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 border border-dashed border-border/40 rounded-xl text-center text-xs text-muted-foreground bg-background/20">
                    No time logs recorded for this task yet.
                  </div>
                )}
              </div>
            </div>
          )}

        </form>
      </SideCanvas>
      
      {/* GLOBAL FLOATING TIMER BAR */}
      {activeTimer && (
        <div className="fixed bottom-6 right-6 left-6 md:left-auto md:w-96 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="bg-card/95 border border-primary/25 shadow-2xl shadow-primary/10 rounded-2xl p-4 flex flex-col gap-3 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-border/40 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xxs font-bold text-primary bg-primary/10 rounded px-2 py-0.5">
                  {activeTimer.taskCode}
                </span>
                <span className="text-xs font-semibold text-foreground truncate max-w-[180px]" title={activeTimer.taskTitle}>
                  {activeTimer.taskTitle}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Tracking</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary animate-spin" style={{ animationDuration: '6s' }} />
                <span className="font-mono text-xl font-bold tracking-tight text-foreground">
                  {formatSeconds(timerElapsed)}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                {activeTimer.isRunning ? (
                  <Button
                    onClick={() => handlePauseTimer(activeTimer.taskId)}
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 rounded-full hover:bg-muted border-amber-500/20 hover:border-amber-500/40"
                  >
                    <Pause className="h-4 w-4 text-amber-500 fill-amber-500" />
                  </Button>
                ) : (
                  <Button
                    onClick={() => handleStartTimer(activeTimer.taskId)}
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 rounded-full hover:bg-muted border-emerald-500/20 hover:border-emerald-500/40"
                  >
                    <Play className="h-4 w-4 text-emerald-500 fill-emerald-500" />
                  </Button>
                )}
                <Button
                  onClick={() => handleStopTimer(activeTimer.taskId)}
                  size="sm"
                  variant="destructive"
                  className="h-8 w-8 p-0 rounded-full bg-red-500 hover:bg-red-600 text-white"
                >
                  <Square className="h-3 w-3 fill-white text-white" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ERROR ALERT SIDE CANVAS */}
      <SideCanvas
        isOpen={isErrorAlertOpen}
        onClose={() => setIsErrorAlertOpen(false)}
        title="Notification"
        footer={
          <div className="flex justify-end">
            <Button onClick={() => setIsErrorAlertOpen(false)}>Close</Button>
          </div>
        }
      >
        <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      </SideCanvas>

      {/* STOP TIMER CONFIRMATION SIDE CANVAS */}
      <SideCanvas
        isOpen={isStopTimerConfirmOpen}
        onClose={() => setIsStopTimerConfirmOpen(false)}
        title="Log Time"
        subtitle="Stop tracking and record your work"
        footer={
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsStopTimerConfirmOpen(false)}>Cancel</Button>
            <Button type="submit" form="form-stop-timer" className="bg-red-500 hover:bg-red-600 text-white">Stop & Log Time</Button>
          </div>
        }
      >
        <form id="form-stop-timer" onSubmit={handleConfirmStopTimer} className="space-y-5">
          <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/20 text-primary rounded-xl text-sm font-semibold">
            <Clock className="h-5 w-5 shrink-0 mt-0.5" />
            <span>Are you sure you want to stop tracking and log your hours?</span>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Log Notes / Work Description</label>
            <input
              type="text"
              required
              value={stopTimerDesc}
              onChange={e => setStopTimerDesc(e.target.value)}
              placeholder="e.g. Developed API integration, fixed bugs"
              className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </form>
      </SideCanvas>

    </Layout>
  );
}
