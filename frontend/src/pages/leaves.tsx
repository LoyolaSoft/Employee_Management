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
import { Calendar, CheckCircle2, XCircle, Clock, Plus, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface LeaveRequest {
  id: string;
  employeeName: string;
  employeeCode: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: string;
  approvedBy: string | null;
  createdAt: string;
}

interface LeaveType {
  id: string;
  name: string;
  defaultDaysPerYear: number;
}

export default function Leaves() {
  const { user } = useSelector((state: RootState) => state.auth);
  const { success, error } = useToast();
  const isHRorAdmin = user?.role === 'SuperAdmin' || user?.role === 'HRManager';

  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [myLeaves, setMyLeaves] = useState<LeaveRequest[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'my' | 'pending'>('my');

  // Form State
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  // Fetch the employee ID corresponding to current logged in user
  const fetchEmployeeId = async () => {
    if (!user) return;
    try {
      const res = await api.get(`/employees?search=${user.email}`);
      if (res.data.length > 0) {
        setEmployeeId(res.data[0].id);
      }
    } catch (err) {
      console.error('Failed to resolve employee ID', err);
    }
  };

  const fetchLookups = async () => {
    try {
      const res = await api.get('/leavetypes');
      setLeaveTypes(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMyLeaves = async () => {
    if (!employeeId) return;
    try {
      const res = await api.get(`/leaves?employeeId=${employeeId}`);
      setMyLeaves(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPendingLeaves = async () => {
    if (!isHRorAdmin) return;
    try {
      const res = await api.get(`/leaves?status=Pending`);
      setPendingLeaves(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEmployeeId();
    fetchLookups();
  }, [user]);

  useEffect(() => {
    if (employeeId) {
      fetchMyLeaves();
      fetchPendingLeaves();
      setLoading(false);
    }
  }, [employeeId]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return;
    setFormError(null);
    setActionLoading(true);

    try {
      await api.post(`/leaves/apply?employeeId=${employeeId}`, {
        leaveTypeId,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        reason
      });
      // Clear Form
      setLeaveTypeId(''); setStartDate(''); setEndDate(''); setReason('');
      fetchMyLeaves();
      fetchPendingLeaves();
      success('Leave application submitted successfully!');
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to submit leave application.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleProcess = async (leaveId: string, approve: boolean) => {
    try {
      await api.post(`/leaves/${leaveId}/process`, {
        approve,
        approverId: employeeId // HRManager employeeId
      });
      success(`Leave request ${approve ? 'approved' : 'rejected'} successfully!`);
      fetchMyLeaves();
      fetchPendingLeaves();
    } catch (err: any) {
      console.error(err);
      error(err.response?.data?.message || 'Failed to process leave request.');
    }
  };

  return (
    <Layout title="Leave Management">
      <Head>
        <title>Leaves | Workforce Portal</title>
      </Head>

      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Left Column: Apply Form */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Apply for Leave
              </CardTitle>
              <CardDescription>Submit a new request for time off.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleApply} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Leave Type</label>
                  <select
                    required
                    value={leaveTypeId}
                    onChange={e => setLeaveTypeId(e.target.value)}
                    className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Select leave type...</option>
                    {leaveTypes.map(lt => (
                      <option key={lt.id} value={lt.id}>{lt.name} ({lt.defaultDaysPerYear} days/yr)</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Start Date</label>
                    <DatePicker required value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">End Date</label>
                    <DatePicker required value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Reason for Leave</label>
                  <textarea
                    required
                    rows={4}
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    placeholder="Brief description of why you require leave..."
                    className="mt-1 w-full rounded-md border border-input bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <Button type="submit" disabled={actionLoading || !employeeId} className="w-full flex items-center justify-center gap-2">
                  {actionLoading ? 'Submitting...' : (
                    <>
                      <Plus className="h-4 w-4" />
                      Submit Application
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Leaves List */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="p-4 border-b border-border flex flex-row items-center justify-between">
              <div className="flex items-center gap-2 border border-border rounded-lg p-0.5 bg-muted/30">
                <button
                  onClick={() => setActiveTab('my')}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all-300 ${
                    activeTab === 'my' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  My Requests
                </button>
                {isHRorAdmin && (
                  <button
                    onClick={() => setActiveTab('pending')}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all-300 ${
                      activeTab === 'pending' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground'
                    }`}
                  >
                    Pending Approvals ({pendingLeaves.length})
                  </button>
                )}
              </div>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { fetchMyLeaves(); fetchPendingLeaves(); }}>
                <RefreshCw className="h-4 w-4 text-muted-foreground" />
              </Button>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {loading ? (
                <div className="flex h-40 w-full items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                </div>
              ) : activeTab === 'my' ? (
                // My Leaves Table
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Duration</th>
                      <th className="px-6 py-4">Days</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Processed By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {myLeaves.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                          You have not submitted any leave applications.
                        </td>
                      </tr>
                    ) : (
                      myLeaves.map(leave => (
                        <tr key={leave.id} className="hover:bg-muted/10">
                          <td className="px-6 py-4 font-semibold text-foreground">{leave.leaveType}</td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {new Date(leave.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} -{' '}
                            {new Date(leave.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </td>
                          <td className="px-6 py-4 font-semibold text-primary">{leave.totalDays} days</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                              leave.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500' :
                              leave.status === 'Rejected' ? 'bg-red-500/10 text-red-500' :
                              'bg-amber-500/10 text-amber-500'
                            }`}>
                              {leave.status === 'Approved' ? <CheckCircle2 className="h-3 w-3" /> :
                               leave.status === 'Rejected' ? <XCircle className="h-3 w-3" /> :
                               <Clock className="h-3 w-3" />}
                              {leave.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">{leave.approvedBy || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                // Pending Approvals Table (Admin only)
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Duration</th>
                      <th className="px-6 py-4">Reason</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {pendingLeaves.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                          No pending leave requests to process.
                        </td>
                      </tr>
                    ) : (
                      pendingLeaves.map(leave => (
                        <tr key={leave.id} className="hover:bg-muted/10">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-semibold text-foreground">{leave.employeeName}</span>
                              <span className="text-xs font-mono text-muted-foreground">{leave.employeeCode}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-semibold text-foreground">{leave.leaveType}</td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {new Date(leave.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} -{' '}
                            {new Date(leave.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}{' '}
                            <span className="font-bold text-primary">({leave.totalDays}d)</span>
                          </td>
                          <td className="px-6 py-4 max-w-xs truncate text-muted-foreground" title={leave.reason}>
                            {leave.reason}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button onClick={() => handleProcess(leave.id, true)} size="sm" className="bg-emerald-600 hover:bg-emerald-500 h-8 px-3">
                                Approve
                              </Button>
                              <Button onClick={() => handleProcess(leave.id, false)} size="sm" variant="outline" className="border-red-500/30 text-red-500 hover:bg-red-500/10 h-8 px-3">
                                Reject
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </Layout>
  );
}
