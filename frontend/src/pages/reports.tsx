import { useEffect, useState } from 'react';
import Head from 'next/head';
import Layout from '@/components/Layout';
import api from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DatePicker } from '@/components/ui/DatePicker';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Layers,
  Users,
  Clock,
  ClipboardList,
  CheckCircle,
  Filter,
  Eye,
  AlertCircle,
  HelpCircle,
  FileDown
} from 'lucide-react';

interface Project {
  id: string;
  name: string;
  code: string;
}

interface Department {
  id: string;
  name: string;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  email: string;
}

type ReportType = 'Tasks' | 'Attendance' | 'Leaves' | 'Employees' | 'Timesheets';

interface ColumnOption {
  key: string;
  label: string;
}

export default function Reports() {
  const { user: currentUser } = useSelector((state: RootState) => state.auth);
  const isAdminOrPM = currentUser?.role === 'SuperAdmin' || currentUser?.role === 'HRManager' || currentUser?.role === 'ProjectManager';

  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [reportType, setReportType] = useState<ReportType>('Tasks');
  
  // Filters State
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

  // Loaded Options
  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Selected Columns
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  
  // Data States
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Column definitions for each report type
  const columnConfigs: Record<ReportType, ColumnOption[]> = {
    Tasks: [
      { key: 'taskCode', label: 'Task Code' },
      { key: 'title', label: 'Title' },
      { key: 'description', label: 'Description' },
      { key: 'type', label: 'Type' },
      { key: 'priority', label: 'Priority' },
      { key: 'status', label: 'Status' },
      { key: 'assignee', label: 'Assignee' },
      { key: 'reporter', label: 'Reporter' },
      { key: 'project', label: 'Project Name' },
      { key: 'dueDate', label: 'Due Date' },
      { key: 'estimatedHours', label: 'Est. Hours' },
      { key: 'actualHours', label: 'Actual Hours' },
      { key: 'createdAt', label: 'Created At' }
    ],
    Attendance: [
      { key: 'employeeName', label: 'Employee Name' },
      { key: 'employeeCode', label: 'Employee Code' },
      { key: 'department', label: 'Department' },
      { key: 'date', label: 'Date' },
      { key: 'checkInTime', label: 'Check-In' },
      { key: 'checkInLocation', label: 'Check-In Location' },
      { key: 'checkOutTime', label: 'Check-Out' },
      { key: 'checkOutLocation', label: 'Check-Out Location' },
      { key: 'status', label: 'Status' },
      { key: 'workHours', label: 'Work Hours' },
      { key: 'overtimeHours', label: 'Overtime' }
    ],
    Leaves: [
      { key: 'employeeName', label: 'Employee Name' },
      { key: 'employeeCode', label: 'Employee Code' },
      { key: 'department', label: 'Department' },
      { key: 'leaveType', label: 'Leave Type' },
      { key: 'startDate', label: 'Start Date' },
      { key: 'endDate', label: 'End Date' },
      { key: 'totalDays', label: 'Total Days' },
      { key: 'status', label: 'Status' },
      { key: 'reason', label: 'Reason' }
    ],
    Employees: [
      { key: 'employeeCode', label: 'Code' },
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'department', label: 'Department' },
      { key: 'designation', label: 'Designation' },
      { key: 'phone', label: 'Phone Number' },
      { key: 'joiningDate', label: 'Joining Date' },
      { key: 'salary', label: 'Salary ($)' },
      { key: 'isActive', label: 'Status' }
    ],
    Timesheets: [
      { key: 'employeeName', label: 'Employee Name' },
      { key: 'employeeCode', label: 'Employee Code' },
      { key: 'department', label: 'Department' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'projectCode', label: 'Project Code' },
      { key: 'taskCode', label: 'Task Code' },
      { key: 'taskTitle', label: 'Task Title' },
      { key: 'date', label: 'Date' },
      { key: 'hours', label: 'Hours Logged' },
      { key: 'description', label: 'Description' },
      { key: 'createdAt', label: 'Logged At' }
    ]
  };

  // Fetch current user employee ID
  const fetchEmployeeId = async () => {
    if (!currentUser) return;
    try {
      const res = await api.get(`/employees?search=${currentUser.email}`);
      if (res.data.length > 0) {
        const empId = res.data[0].id;
        setEmployeeId(empId);
        if (!isAdminOrPM) {
          setSelectedEmployeeId(empId);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load dropdown lists
  const loadFiltersData = async () => {
    try {
      const [projRes, deptRes] = await Promise.all([
        api.get('/projects'),
        api.get('/departments')
      ]);
      setProjects(projRes.data);
      setDepartments(deptRes.data);

      if (isAdminOrPM) {
        const empRes = await api.get('/employees');
        setEmployees(empRes.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEmployeeId();
    loadFiltersData();
  }, [currentUser]);

  // Set default checked columns when report type changes
  useEffect(() => {
    const defaultCols = columnConfigs[reportType].map(c => c.key);
    setSelectedColumns(defaultCols);
    setPreviewData([]);
    setErrorMsg(null);
  }, [reportType]);

  const handleCheckboxChange = (key: string) => {
    setSelectedColumns(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleSelectAll = () => {
    setSelectedColumns(columnConfigs[reportType].map(c => c.key));
  };

  const handleSelectNone = () => {
    setSelectedColumns([]);
  };

  const buildQueryUrl = () => {
    let url = `/reports/${reportType.toLowerCase()}`;
    const params = new URLSearchParams();

    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    if (reportType === 'Tasks' || reportType === 'Timesheets') {
      if (selectedProjectId) params.append('projectId', selectedProjectId);
      if (selectedEmployeeId) params.append('employeeId', selectedEmployeeId);
    } else if (reportType === 'Attendance' || reportType === 'Leaves') {
      if (selectedDepartmentId) params.append('departmentId', selectedDepartmentId);
      if (selectedEmployeeId) params.append('employeeId', selectedEmployeeId);
    } else if (reportType === 'Employees') {
      if (selectedDepartmentId) params.append('departmentId', selectedDepartmentId);
    }

    const queryString = params.toString();
    return queryString ? `${url}?${queryString}` : url;
  };

  const fetchReportData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const url = buildQueryUrl();
      const res = await api.get(url);
      setPreviewData(res.data);
      if (res.data.length === 0) {
        setErrorMsg('No records found for the selected criteria.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to fetch report data.');
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = () => {
    if (previewData.length === 0) {
      alert('No data to export. Please query the report first.');
      return;
    }

    if (selectedColumns.length === 0) {
      alert('Please select at least one column to export.');
      return;
    }

    const headers = columnConfigs[reportType].filter(c => selectedColumns.includes(c.key));
    
    // Create CSV rows
    const csvHeaderRow = headers.map(h => `"${h.label.replace(/"/g, '""')}"`).join(',');
    const csvBodyRows = previewData.map(row => {
      return headers.map(h => {
        const val = row[h.key];
        let displayVal = val === null || val === undefined ? '' : String(val);

        if (val && (h.key === 'checkInTime' || h.key === 'checkOutTime')) {
          try {
            const dateStr = String(val);
            const parsedDate = new Date(dateStr.endsWith('Z') ? dateStr : dateStr + 'Z');
            displayVal = parsedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          } catch (e) {}
        } else if (val && h.key === 'createdAt') {
          try {
            const dateStr = String(val);
            const parsedDate = new Date(dateStr.endsWith('Z') ? dateStr : dateStr + 'Z');
            displayVal = parsedDate.toLocaleString();
          } catch (e) {}
        }

        return `"${displayVal.replace(/"/g, '""')}"`;
      }).join(',');
    });

    const csvContent = [csvHeaderRow, ...csvBodyRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${reportType}_Report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Layout title="Dynamic Custom Reports">
      <Head>
        <title>Reports Generator | Workforce Portal</title>
      </Head>

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-outfit tracking-tight">Enterprise Reporting Engine</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Build, preview, and download custom dynamic reports for your work analytics.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          {/* Sidebar Controls (1 Column) */}
          <div className="lg:col-span-1 space-y-6">
            {/* Report Types Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">1. Select Report Type</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <button
                  onClick={() => setReportType('Tasks')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold rounded-lg border transition-all duration-200 ${
                    reportType === 'Tasks'
                      ? 'bg-primary border-primary text-white shadow-md shadow-primary/20'
                      : 'bg-card border-border hover:bg-muted text-foreground'
                  }`}
                >
                  <ClipboardList className="h-4 w-4 shrink-0" />
                  <span>Tasks Report</span>
                </button>
                <button
                  onClick={() => setReportType('Attendance')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold rounded-lg border transition-all duration-200 ${
                    reportType === 'Attendance'
                      ? 'bg-primary border-primary text-white shadow-md shadow-primary/20'
                      : 'bg-card border-border hover:bg-muted text-foreground'
                  }`}
                >
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>Attendance Report</span>
                </button>
                <button
                  onClick={() => setReportType('Leaves')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold rounded-lg border transition-all duration-200 ${
                    reportType === 'Leaves'
                      ? 'bg-primary border-primary text-white shadow-md shadow-primary/20'
                      : 'bg-card border-border hover:bg-muted text-foreground'
                  }`}
                >
                  <Calendar className="h-4 w-4 shrink-0" />
                  <span>Leaves Report</span>
                </button>
                {isAdminOrPM && (
                  <button
                    onClick={() => setReportType('Employees')}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold rounded-lg border transition-all duration-200 ${
                      reportType === 'Employees'
                        ? 'bg-primary border-primary text-white shadow-md shadow-primary/20'
                        : 'bg-card border-border hover:bg-muted text-foreground'
                    }`}
                  >
                    <Users className="h-4 w-4 shrink-0" />
                    <span>Employees Report</span>
                  </button>
                )}
                <button
                  onClick={() => setReportType('Timesheets')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold rounded-lg border transition-all duration-200 ${
                    reportType === 'Timesheets'
                      ? 'bg-primary border-primary text-white shadow-md shadow-primary/20'
                      : 'bg-card border-border hover:bg-muted text-foreground'
                  }`}
                >
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>Timesheets Report</span>
                </button>
              </CardContent>
            </Card>

            {/* Filters Card */}
            <Card>
              <CardHeader className="pb-3 border-b border-border/10">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Filter className="h-4 w-4 text-primary" />
                  2. Apply Filters
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {/* Date range filters */}
                {reportType !== 'Employees' && (
                  <>
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">From Date</label>
                      <DatePicker value={startDate} onChange={e => setStartDate(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">To Date</label>
                      <DatePicker value={endDate} onChange={e => setEndDate(e.target.value)} />
                    </div>
                  </>
                )}

                {/* Project Filter (Tasks & Timesheets) */}
                {(reportType === 'Tasks' || reportType === 'Timesheets') && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Project</label>
                    <select
                      value={selectedProjectId}
                      onChange={e => setSelectedProjectId(e.target.value)}
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">All Projects</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Department Filter (Admins/PMs for Attendance, Leaves, Employees) */}
                {isAdminOrPM && reportType !== 'Tasks' && reportType !== 'Timesheets' && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Department</label>
                    <select
                      value={selectedDepartmentId}
                      onChange={e => setSelectedDepartmentId(e.target.value)}
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">All Departments</option>
                      {departments.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Employee Filter (Admins/PMs for Tasks, Attendance, Leaves) */}
                {isAdminOrPM && reportType !== 'Employees' && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Employee</label>
                    <select
                      value={selectedEmployeeId}
                      onChange={e => setSelectedEmployeeId(e.target.value)}
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">All Employees</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeCode})</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Lock indicator for regular employees */}
                {!isAdminOrPM && reportType !== 'Employees' && (
                  <div className="rounded-lg bg-primary/5 border border-primary/10 p-3 text-xxs text-muted-foreground">
                    <CheckCircle className="h-3.5 w-3.5 text-primary inline mr-1" />
                    Locked to your employee profile data.
                  </div>
                )}

                <Button onClick={fetchReportData} className="w-full flex items-center justify-center gap-2 mt-2" disabled={loading}>
                  <Eye className="h-4 w-4" />
                  {loading ? 'Querying...' : 'Query Report'}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Builder Panel (3 Columns) */}
          <div className="lg:col-span-3 space-y-6">
            {/* Dynamic Fields Picker Card */}
            <Card>
              <CardHeader className="pb-3 border-b border-border/10 flex flex-row items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">3. Select Columns to Include</CardTitle>
                  <CardDescription className="text-xxs">Check columns to include in your output. Drag and reorder logic is configured by column layout.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <button onClick={handleSelectAll} className="text-xxs font-bold text-primary hover:underline">Select All</button>
                  <span className="text-xxs text-muted-foreground/30">|</span>
                  <button onClick={handleSelectNone} className="text-xxs font-bold text-primary hover:underline">Select None</button>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {columnConfigs[reportType].map(col => (
                    <label
                      key={col.key}
                      className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer select-none transition-all duration-200 ${
                        selectedColumns.includes(col.key)
                          ? 'border-primary/30 bg-primary/5 text-foreground font-semibold shadow-sm'
                          : 'border-border/40 hover:bg-muted/40 text-muted-foreground'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedColumns.includes(col.key)}
                        onChange={() => handleCheckboxChange(col.key)}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary/30 cursor-pointer"
                      />
                      <span className="text-xs">{col.label}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Preview & Actions Card */}
            <Card className="flex-1 flex flex-col min-h-[400px]">
              <CardHeader className="pb-3 border-b border-border/10 flex flex-row items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                    4. Data Preview
                  </CardTitle>
                  <CardDescription className="text-xxs">Displaying queried result set. Dynamic CSV fields export will match chosen checkboxes.</CardDescription>
                </div>
                <Button
                  onClick={downloadCsv}
                  disabled={previewData.length === 0 || selectedColumns.length === 0}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 h-9 text-xs"
                >
                  <Download className="h-4 w-4" />
                  Export to CSV
                </Button>
              </CardHeader>

              <CardContent className="p-0 flex-1 flex flex-col justify-center">
                {loading ? (
                  <div className="flex h-64 items-center justify-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                  </div>
                ) : errorMsg ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground space-y-3">
                    <AlertCircle className="h-10 w-10 text-muted-foreground/45" />
                    <span className="text-xs font-semibold">{errorMsg}</span>
                  </div>
                ) : previewData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground space-y-3">
                    <FileDown className="h-10 w-10 text-muted-foreground/35 animate-bounce" style={{ animationDuration: '3s' }} />
                    <span className="text-xs font-semibold">Ready to generate report data</span>
                    <span className="text-xxs text-muted-foreground/60 max-w-xs">Configure your filters and columns, then click "Query Report" to load data preview.</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto w-full flex-1">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          {columnConfigs[reportType]
                            .filter(col => selectedColumns.includes(col.key))
                            .map(col => (
                              <th key={col.key} className="px-6 py-4">{col.label}</th>
                            ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border text-xs">
                        {previewData.slice(0, 10).map((row, idx) => (
                          <tr key={idx} className="hover:bg-muted/10 transition-colors">
                            {columnConfigs[reportType]
                              .filter(col => selectedColumns.includes(col.key))
                              .map(col => {
                                const val = row[col.key];
                                let displayVal = val === null || val === undefined ? '-' : String(val);

                                if (val && (col.key === 'checkInTime' || col.key === 'checkOutTime')) {
                                  try {
                                    const dateStr = String(val);
                                    const parsedDate = new Date(dateStr.endsWith('Z') ? dateStr : dateStr + 'Z');
                                    displayVal = parsedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                                  } catch (e) {}
                                } else if (val && col.key === 'createdAt') {
                                  try {
                                    const dateStr = String(val);
                                    const parsedDate = new Date(dateStr.endsWith('Z') ? dateStr : dateStr + 'Z');
                                    displayVal = parsedDate.toLocaleString();
                                  } catch (e) {}
                                }

                                return (
                                  <td key={col.key} className="px-6 py-3.5 text-foreground max-w-[200px] truncate" title={displayVal}>
                                    {displayVal}
                                  </td>
                                );
                              })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {previewData.length > 10 && (
                      <div className="p-4 text-center border-t border-border text-xxs text-muted-foreground font-semibold">
                        Showing first 10 rows of {previewData.length} records. The exported file will contain the full set.
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
