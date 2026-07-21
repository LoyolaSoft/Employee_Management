import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Users, CheckCircle, Clock, ArrowRight, Briefcase, TrendingUp, UserCheck, UserX } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import Link from 'next/link';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import { MapPin } from 'lucide-react';
import api from '@/services/api';

const MapComponent = dynamic(() => import('./MapComponent'), { 
  ssr: false,
  loading: () => <div className="h-[400px] w-full flex items-center justify-center bg-muted/20 animate-pulse rounded-lg border border-border/50">Loading map...</div>
});

interface PerformanceData {
  name: string;
  completed: number;
  assigned: number;
  hours: number;
}

interface ActiveTask {
  id: string;
  title: string;
  assignee: string;
  status: string;
  priority: string;
}

interface EmployeeOverview {
  id: string;
  name: string;
  role: string;
  status: string;
  tasksToday: number;
  performance: string;
  checkInTime?: string;
}

interface CheckInLocation {
  employeeId: string;
  name: string;
  latitude: string;
  longitude: string;
  checkInTime: string;
}

interface AdminDashboardData {
  performanceRate: string;
  checkedInCount: number;
  totalEmployees: number;
  tasksTodayCount: number;
  completedTasksToday: number;
  avgHours: number;
  teamPerformanceOverview: PerformanceData[];
  activeTaskList: ActiveTask[];
  employeeOverviewList: EmployeeOverview[];
  checkInLocations: CheckInLocation[];
}

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await api.get('/dashboard/admin');
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch admin dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent p-6 rounded-2xl border border-indigo-500/10">
        <div>
          <h1 className="text-2xl font-bold font-outfit tracking-tight text-foreground">Manager Workspace</h1>
          <p className="text-sm text-muted-foreground mt-1">Overview of team performance, active tasks, and attendance.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="flex items-center gap-2">
            <Clock className="w-4 h-4" /> Export Timesheets
          </Button>
          <Button className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" /> Assign Tasks
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="transition-all duration-300 hover:shadow-md hover:-translate-y-1 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Team Performance</CardTitle>
            <div className="p-2 bg-emerald-500/10 rounded-lg"><TrendingUp className="h-5 w-5 text-emerald-500" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-outfit">{data.performanceRate}</div>
            <p className="text-xs text-muted-foreground mt-1 text-emerald-500 flex items-center">Based on today's tasks</p>
          </CardContent>
        </Card>
        
        <Card className="transition-all duration-300 hover:shadow-md hover:-translate-y-1 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Checked In</CardTitle>
            <div className="p-2 bg-blue-500/10 rounded-lg"><UserCheck className="h-5 w-5 text-blue-500" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-outfit">{data.checkedInCount} / {data.totalEmployees}</div>
            <p className="text-xs text-muted-foreground mt-1">Currently active online</p>
          </CardContent>
        </Card>

        <Card className="transition-all duration-300 hover:shadow-md hover:-translate-y-1 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tasks Today</CardTitle>
            <div className="p-2 bg-purple-500/10 rounded-lg"><Briefcase className="h-5 w-5 text-purple-500" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-outfit">{data.tasksTodayCount}</div>
            <p className="text-xs text-muted-foreground mt-1">{data.completedTasksToday} completed so far</p>
          </CardContent>
        </Card>

        <Card className="transition-all duration-300 hover:shadow-md hover:-translate-y-1 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Hours</CardTitle>
            <div className="p-2 bg-orange-500/10 rounded-lg"><Clock className="h-5 w-5 text-orange-500" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-outfit">{data.avgHours.toFixed(1)}h</div>
            <p className="text-xs text-muted-foreground mt-1">Per employee this week</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Performance Overview Chart */}
        <Card className="col-span-1 shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>Team Performance Overview</CardTitle>
            <CardDescription>Tasks assigned vs completed, and total hours worked</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {data.teamPerformanceOverview.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.teamPerformanceOverview}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="left" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="assigned" name="Assigned Tasks" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="left" dataKey="completed" name="Completed Tasks" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="hours" name="Avg Hours" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>

        {/* Active Task List */}
        <Card className="col-span-1 shadow-sm border-border/50 flex flex-col">
          <CardHeader>
            <CardTitle>Active Task List</CardTitle>
            <CardDescription>Recent tasks across the team</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto">
            <div className="space-y-4">
              {data.activeTaskList.length > 0 ? data.activeTaskList.map(task => (
                <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                  <div>
                    <h4 className="font-semibold text-sm">{task.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">Assigned to: <span className="font-medium text-foreground">{task.assignee}</span></p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      task.status === 'InProgress' ? 'bg-blue-500/10 text-blue-500' :
                      task.status === 'Review' ? 'bg-purple-500/10 text-purple-500' :
                      'bg-gray-500/10 text-gray-500'
                    }`}>
                      {task.status}
                    </span>
                  </div>
                </div>
              )) : (
                <div className="text-center text-sm text-muted-foreground py-8">No active tasks</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Check-In Locations Map */}
      <Card className="shadow-sm border-border/50 col-span-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" /> Today's Check-Ins</CardTitle>
            <CardDescription>Live geographical overview of employee check-ins</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {data.checkInLocations && data.checkInLocations.length > 0 ? (
            <MapComponent locations={data.checkInLocations} />
          ) : (
            <div className="h-[400px] flex items-center justify-center border border-dashed border-border rounded-lg bg-muted/10 text-muted-foreground">
              No check-in locations available for today
            </div>
          )}
        </CardContent>
      </Card>

      {/* Employee Overview Table */}
      <Card className="shadow-sm border-border/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Employee Overview</CardTitle>
            <CardDescription>View status and performance for all team members</CardDescription>
          </div>
          <Button variant="ghost" size="sm" className="hidden md:flex">View Full Directory</Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 rounded-t-lg">
                <tr>
                  <th className="px-4 py-3 font-medium rounded-tl-lg">Employee</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Check-In Time</th>
                  <th className="px-4 py-3 font-medium">Tasks Today</th>
                  <th className="px-4 py-3 font-medium">Performance</th>
                  <th className="px-4 py-3 font-medium text-right rounded-tr-lg">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {data.employeeOverviewList.length > 0 ? data.employeeOverviewList.map((emp) => (
                  <tr key={emp.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-4 py-4 font-medium text-foreground flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                        {emp.name.charAt(0)}
                      </div>
                      {emp.name}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">{emp.role}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${
                        (emp.status === 'Present' || emp.status === 'Checked In') ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${(emp.status === 'Present' || emp.status === 'Checked In') ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                        {(emp.status === 'Present' || emp.status === 'Checked In') ? 'Checked In' : emp.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-muted-foreground">
                      {emp.checkInTime ? new Date(emp.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-4 py-4">{emp.tasksToday} Tasks</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-full bg-muted rounded-full h-1.5 max-w-[80px]">
                          <div className="bg-primary h-1.5 rounded-full" style={{ width: emp.performance }}></div>
                        </div>
                        <span className="text-xs font-medium">{emp.performance}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => router.push(`/employee/${emp.id}`)}
                      >
                        View Profile <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={7} className="text-center py-6 text-muted-foreground">No employees found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
