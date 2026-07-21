import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CheckCircle, Clock, CalendarDays, TrendingUp, Play, Square, Award } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '@/services/api';
import { useToast } from '@/components/ui/Toast';

interface PersonalPerformance {
  name: string;
  completionRate: number;
  hours: number;
}

interface MyTask {
  id: string;
  title: string;
  project: string;
  status: string;
  deadline: string;
}

interface EmployeeDashboardData {
  employeeId: string;
  isCheckedIn: boolean;
  checkInStatusText: string;
  weeklyHours: number;
  taskCompletionRate: string;
  personalPerformance: PersonalPerformance[];
  myTasks: MyTask[];
}

export default function EmployeeDashboard() {
  const [data, setData] = useState<EmployeeDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const { success, error } = useToast();

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/dashboard/employee/me');
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch employee dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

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

  const handleAttendanceToggle = async () => {
    if (!data) return;
    setActionLoading(true);
    try {
      const { gps, ip } = await getIpAndGps();
      if (data.isCheckedIn) {
        await api.post('/attendance/check-out', {
          employeeId: data.employeeId,
          gps,
          ipAddress: ip
        });
        success('Checked out successfully!');
      } else {
        await api.post('/attendance/check-in', {
          employeeId: data.employeeId,
          gps,
          ipAddress: ip
        });
        success('Checked in successfully!');
      }
      // Refetch to get updated status
      await fetchDashboard();
    } catch (err: any) {
      console.error('Failed to update attendance status', err);
      error(err.response?.data?.message || 'Failed to update attendance status');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent p-6 rounded-2xl border border-emerald-500/10">
        <div>
          <h1 className="text-2xl font-bold font-outfit tracking-tight text-foreground">Welcome back, Employee</h1>
          <p className="text-sm text-muted-foreground mt-1">Here is your daily summary and pending tasks.</p>
        </div>
        <div className="flex items-center gap-3">
          {data.isCheckedIn ? (
            <Button 
              variant="destructive" 
              onClick={handleAttendanceToggle} 
              disabled={actionLoading}
              className="flex items-center gap-2 shadow-sm shadow-red-500/20"
            >
              <Square className="w-4 h-4" /> {actionLoading ? 'Loading...' : 'Check Out'}
            </Button>
          ) : (
            <Button 
              onClick={handleAttendanceToggle} 
              disabled={actionLoading}
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 shadow-sm shadow-emerald-500/20 text-white"
            >
              <Play className="w-4 h-4" /> {actionLoading ? 'Loading...' : 'Check In'}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Check-in Info */}
        <Card className="transition-all duration-300 hover:shadow-md bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
            <div className={`p-2 rounded-lg ${data.isCheckedIn ? 'bg-emerald-500/10 text-emerald-500' : 'bg-gray-500/10 text-gray-500'}`}>
              <Clock className="h-5 w-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-outfit flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${data.isCheckedIn ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`}></span>
              {data.isCheckedIn ? 'Checked In' : 'Checked Out'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {data.checkInStatusText}
            </p>
          </CardContent>
        </Card>

        {/* Weekly Hours */}
        <Card className="transition-all duration-300 hover:shadow-md bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Weekly Hours</CardTitle>
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500"><CalendarDays className="h-5 w-5" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-outfit">{data.weeklyHours.toFixed(1)}h</div>
            <p className="text-xs text-muted-foreground mt-1">Goal: 40h this week</p>
            <div className="w-full bg-muted rounded-full h-1.5 mt-3">
              <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, (data.weeklyHours / 40) * 100)}%` }}></div>
            </div>
          </CardContent>
        </Card>

        {/* Task Completion Rate */}
        <Card className="transition-all duration-300 hover:shadow-md bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Task Completion</CardTitle>
            <div className="p-2 bg-purple-500/10 rounded-lg text-purple-500"><Award className="h-5 w-5" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-outfit">{data.taskCompletionRate}</div>
            <p className="text-xs text-muted-foreground mt-1 text-emerald-500 flex items-center"><TrendingUp className="w-3 h-3 mr-1" /> Over last 30 days</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Personal Performance Chart */}
        <Card className="col-span-1 md:col-span-2 shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>My Performance Overview</CardTitle>
            <CardDescription>Your daily task completion rate vs hours logged</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {data.personalPerformance.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.personalPerformance}>
                  <defs>
                    <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }} />
                  <Area type="monotone" dataKey="completionRate" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRate)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>

        {/* My Tasks List */}
        <Card className="col-span-1 shadow-sm border-border/50 flex flex-col">
          <CardHeader>
            <CardTitle>My Tasks</CardTitle>
            <CardDescription>Items requiring your attention</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto">
            <div className="space-y-4">
              {data.myTasks.length > 0 ? data.myTasks.map(task => (
                <div key={task.id} className="p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      task.status === 'InProgress' ? 'bg-blue-500/10 text-blue-500' :
                      task.status === 'Review' ? 'bg-purple-500/10 text-purple-500' :
                      'bg-gray-500/10 text-gray-500'
                    }`}>
                      {task.status}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center"><Clock className="w-3 h-3 mr-1" /> {task.deadline}</span>
                  </div>
                  <h4 className="font-semibold text-sm text-foreground">{task.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1">{task.project}</p>
                  <div className="mt-3">
                    <Button size="sm" variant="outline" className="w-full text-xs py-1 h-8">View Task</Button>
                  </div>
                </div>
              )) : (
                <div className="text-center text-sm text-muted-foreground py-8">No tasks assigned to you.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
