import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { ArrowLeft, Mail, Phone, MapPin, Briefcase, Clock, CalendarCheck } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '@/services/api';

interface ProfilePerformance {
  name: string;
  completed: number;
  assigned: number;
}

interface ProfileTask {
  id: string;
  title: string;
  project: string;
  status: string;
}

interface EmployeeProfileDashboard {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  location: string;
  status: string;
  joinDate: string;
  tenure: string;
  performance: string;
  recentPerformance: ProfilePerformance[];
  currentTasks: ProfileTask[];
}

export default function EmployeeProfile() {
  const router = useRouter();
  const { id } = router.query;
  const [employee, setEmployee] = useState<EmployeeProfileDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const fetchEmployeeData = async () => {
      try {
        const response = await api.get(`/employees/${id}/dashboard-profile`);
        setEmployee(response.data);
      } catch (err) {
        console.error('Failed to load employee profile dashboard', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEmployeeData();
  }, [id]);

  if (loading || !employee) {
    return (
      <Layout title="Employee Profile">
        <div className="flex h-64 w-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      </Layout>
    );
  }

  return (
    <>
      <Head>
        <title>{employee.name} | WorkDesk</title>
      </Head>
      <Layout title="Employee Profile">
        <div className="space-y-6">
          
          {/* Top Actions */}
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => router.back()} className="flex items-center text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
            </Button>
            <Button variant="outline">Edit Profile</Button>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Profile Info Card */}
            <Card className="md:col-span-1 shadow-sm border-border/50">
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold mb-4 relative">
                    {employee.name.charAt(0)}
                    <span className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-card ${employee.status === 'Checked In' ? 'bg-emerald-500' : 'bg-gray-400'}`}></span>
                  </div>
                  <h2 className="text-xl font-bold font-outfit">{employee.name}</h2>
                  <p className="text-sm text-primary font-medium mt-1">{employee.role}</p>
                  <span className={`mt-3 px-3 py-1 rounded-full text-xs font-medium ${employee.status === 'Checked In' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-gray-500/10 text-gray-500'}`}>
                    {employee.status}
                  </span>
                </div>

                <div className="mt-8 space-y-4">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Briefcase className="w-4 h-4" /> <span>{employee.department}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Mail className="w-4 h-4" /> <span>{employee.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Phone className="w-4 h-4" /> <span>{employee.phone}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" /> <span>{employee.location}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Performance Overview */}
            <div className="md:col-span-2 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Overall Performance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold font-outfit text-primary">{employee.performance}</div>
                    <p className="text-xs text-muted-foreground mt-1">Based on task completion rate</p>
                  </CardContent>
                </Card>
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Tenure</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold font-outfit flex items-center gap-2">
                      <CalendarCheck className="w-6 h-6 text-muted-foreground" />
                      {employee.tenure}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Joined {employee.joinDate}</p>
                  </CardContent>
                </Card>
              </div>

              <Card className="shadow-sm border-border/50">
                <CardHeader>
                  <CardTitle>Recent Performance</CardTitle>
                  <CardDescription>Task completion history for the last 4 weeks</CardDescription>
                </CardHeader>
                <CardContent className="h-[250px]">
                  {employee.recentPerformance.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={employee.recentPerformance}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }} />
                        <Bar dataKey="assigned" name="Assigned Tasks" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="completed" name="Completed Tasks" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground">No recent performance data.</div>
                  )}
                </CardContent>
              </Card>

              {/* Active Tasks snippet */}
              <Card className="shadow-sm border-border/50">
                <CardHeader>
                  <CardTitle>Current Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {employee.currentTasks.length > 0 ? employee.currentTasks.map(task => (
                      <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                        <div>
                          <h4 className="font-semibold text-sm">{task.title}</h4>
                          <p className="text-xs text-muted-foreground mt-0.5">{task.project}</p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          task.status === 'InProgress' ? 'bg-blue-500/10 text-blue-500' : 'bg-gray-500/10 text-gray-500'
                        }`}>
                          {task.status}
                        </span>
                      </div>
                    )) : (
                      <div className="text-sm text-muted-foreground">No active tasks.</div>
                    )}
                  </div>
                </CardContent>
              </Card>

            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}
