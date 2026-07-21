import { useEffect, useState } from 'react';
import Head from 'next/head';
import Layout from '@/components/Layout';
import api from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { Play, Square, MapPin, Calendar, Clock, Award, Shield } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  status: string;
  workHours: number;
  overtimeHours: number;
  checkInGps: string | null;
  checkInIp: string | null;
  checkOutGps: string | null;
  checkOutIp: string | null;
}

interface SummaryData {
  presentCount: number;
  absentCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  totalWorkHours: number;
  totalOvertimeHours: number;
}

const parseDateTime = (dateTimeStr: string) => {
  if (!dateTimeStr) return new Date();
  return new Date(dateTimeStr.endsWith('Z') ? dateTimeStr : dateTimeStr + 'Z');
};

const getLocalTodayString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function Attendance() {
  const { user } = useSelector((state: RootState) => state.auth);
  const { success, error } = useToast();
  const isHRorAdmin = user?.role === 'SuperAdmin' || user?.role === 'HRManager';

  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [allTodayRecords, setAllTodayRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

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

  const fetchLogs = async () => {
    if (!employeeId) return;
    try {
      const res = await api.get(`/attendance?employeeId=${employeeId}`);
      setRecords(res.data);
      // Find today's record
      const todayStr = getLocalTodayString();
      const todayRec = res.data.find((r: AttendanceRecord) => r.date.startsWith(todayStr));
      setTodayRecord(todayRec || null);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAdminData = async () => {
    if (!isHRorAdmin) return;
    try {
      const [sumRes, todayListRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get('/attendance') // Gets all
      ]);
      setSummary(sumRes.data);
      // Filter list to today's only
      const todayStr = getLocalTodayString();
      const filtered = todayListRes.data.filter((r: AttendanceRecord) => r.date.startsWith(todayStr));
      setAllTodayRecords(filtered);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEmployeeId();
  }, [user]);

  useEffect(() => {
    if (employeeId) {
      fetchLogs();
    }
  }, [employeeId]);

  useEffect(() => {
    fetchAdminData();
  }, [employeeId]); // Refetch if employee state completes

  useEffect(() => {
    if (employeeId) {
      setLoading(false);
    }
  }, [records]);

  const getIpAndGps = async (): Promise<{ gps: string | null; ip: string }> => {
    let gps = null;
    let ip = '127.0.0.1';

    // Get IP
    try {
      const ipRes = await fetch('https://api.ipify.org?format=json');
      const ipData = await ipRes.json();
      ip = ipData.ip;
    } catch (err) {
      console.warn('Could not fetch client public IP, defaulting to 127.0.0.1');
    }

    // Get Geolocation
    const getCoords = () =>
      new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
      });

    try {
      const pos = await getCoords();
      gps = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
    } catch (err) {
      console.warn('Location access denied or timed out.');
    }

    return { gps, ip };
  };

  const handleCheckIn = async () => {
    if (!employeeId) return;
    setActionLoading(true);
    try {
      const { gps, ip } = await getIpAndGps();
      await api.post(`/attendance/check-in`, {
        employeeId,
        gps,
        ipAddress: ip
      });
      success('Checked in successfully!');
      fetchLogs();
      fetchAdminData();
    } catch (err: any) {
      error(err.response?.data?.message || 'Check-in failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!employeeId) return;
    setActionLoading(true);
    try {
      const { gps, ip } = await getIpAndGps();
      await api.post(`/attendance/check-out`, {
        employeeId,
        gps,
        ipAddress: ip
      });
      success('Checked out successfully!');
      fetchLogs();
      fetchAdminData();
    } catch (err: any) {
      error(err.response?.data?.message || 'Check-out failed.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Layout title="Attendance Tracker">
      <Head>
        <title>Attendance | Workforce Portal</title>
      </Head>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Check In/Out Widget */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-gradient-to-b from-card to-muted/20 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Workday Clock
              </CardTitle>
              <CardDescription>Record check-in and check-out to log work hours.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-6 text-center">
              
              {/* Status Indicator */}
              <div className="mb-4">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Today's Date</span>
                <h3 className="text-lg font-bold mt-0.5 flex items-center gap-1.5 justify-center">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                </h3>
              </div>

              {/* Action Buttons */}
              {!todayRecord ? (
                <Button
                  onClick={handleCheckIn}
                  disabled={actionLoading || !employeeId}
                  className="w-full h-14 rounded-xl text-base flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
                >
                  <Play className="h-5 w-5 fill-white" />
                  {actionLoading ? 'Locating...' : 'Clock In / Check In'}
                </Button>
              ) : !todayRecord.checkOutTime ? (
                <div className="w-full space-y-4">
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-500 font-semibold">
                    Checked in at {parseDateTime(todayRecord.checkInTime!).toLocaleTimeString()}
                  </div>
                  <Button
                    onClick={handleCheckOut}
                    disabled={actionLoading}
                    variant="destructive"
                    className="w-full h-14 rounded-xl text-base flex items-center justify-center gap-2 shadow-lg shadow-red-500/10"
                  >
                    <Square className="h-5 w-5 fill-white" />
                    {actionLoading ? 'Locating...' : 'Clock Out / Check Out'}
                  </Button>
                </div>
              ) : (
                <div className="w-full rounded-xl bg-muted p-4 text-center border border-border">
                  <Award className="h-8 w-8 text-primary mx-auto mb-2" />
                  <p className="text-sm font-bold text-foreground">Workday Completed!</p>
                  <p className="text-xs text-muted-foreground mt-1">Checked out at {parseDateTime(todayRecord.checkOutTime).toLocaleTimeString()}</p>
                  <p className="text-xs text-primary font-bold mt-2">{todayRecord.workHours} Total Hours</p>
                </div>
              )}

              {/* GPS indicator */}
              {(todayRecord?.checkInGps || todayRecord?.checkOutGps) && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-6 bg-muted/50 px-3 py-1.5 rounded-lg border border-border">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>GPS Logged: {todayRecord.checkInGps || todayRecord.checkOutGps}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Attendance Logs */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Admin Dashboard */}
          {isHRorAdmin && summary && (
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-md">
                  <Shield className="h-5 w-5 text-amber-500" />
                  Admin Controls: Today's Overview
                </CardTitle>
                <CardDescription>Live attendance summary of all organization members.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 py-2">
                <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-xl p-4 text-center">
                  <span className="text-xs font-semibold text-muted-foreground uppercase">Present</span>
                  <div className="text-2xl font-bold font-outfit text-emerald-500 mt-1">{summary.presentCount}</div>
                </div>
                <div className="bg-red-500/5 border border-red-500/15 rounded-xl p-4 text-center">
                  <span className="text-xs font-semibold text-muted-foreground uppercase">Absent</span>
                  <div className="text-2xl font-bold font-outfit text-red-500 mt-1">{summary.absentCount}</div>
                </div>
                <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-4 text-center">
                  <span className="text-xs font-semibold text-muted-foreground uppercase">On Leave</span>
                  <div className="text-2xl font-bold font-outfit text-amber-500 mt-1">{summary.onLeaveCount}</div>
                </div>
                <div className="bg-indigo-500/5 border border-indigo-500/15 rounded-xl p-4 text-center">
                  <span className="text-xs font-semibold text-muted-foreground uppercase">Total Hours Logged</span>
                  <div className="text-2xl font-bold font-outfit text-indigo-500 mt-1">{summary.totalWorkHours}h</div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* User Logs Card */}
          <Card>
            <CardHeader>
              <CardTitle>Attendance History</CardTitle>
              <CardDescription>Your personal check-in/out logs.</CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Check In</th>
                    <th className="px-6 py-3">Check Out</th>
                    <th className="px-6 py-3">Location</th>
                    <th className="px-6 py-3">Work Hours</th>
                    <th className="px-6 py-3">Overtime</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-muted-foreground">
                        No attendance logs found.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-muted/10">
                        <td className="px-6 py-3 font-medium">
                          {new Date(rec.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-3 text-muted-foreground font-mono">
                          {rec.checkInTime ? parseDateTime(rec.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td className="px-6 py-3 text-muted-foreground font-mono">
                          {rec.checkOutTime ? parseDateTime(rec.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td className="px-6 py-3 text-muted-foreground text-xs">
                          {rec.checkInGps || rec.checkInIp ? <div className="flex items-center gap-1" title="Check-In Location"><MapPin className="h-3 w-3 inline text-emerald-500"/>{rec.checkInGps || rec.checkInIp}</div> : null}
                          {rec.checkOutGps || rec.checkOutIp ? <div className="flex items-center gap-1 mt-1" title="Check-Out Location"><MapPin className="h-3 w-3 inline text-rose-500"/>{rec.checkOutGps || rec.checkOutIp}</div> : null}
                          {!(rec.checkInGps || rec.checkInIp) && !(rec.checkOutGps || rec.checkOutIp) ? '-' : null}
                        </td>
                        <td className="px-6 py-3 font-semibold text-primary">{rec.workHours} hrs</td>
                        <td className="px-6 py-3 text-muted-foreground">{rec.overtimeHours} hrs</td>
                        <td className="px-6 py-3">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            rec.status === 'Present' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                          }`}>
                            {rec.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

        </div>
      </div>
    </Layout>
  );
}
