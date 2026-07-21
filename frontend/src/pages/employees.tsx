import { useEffect, useState } from 'react';
import Head from 'next/head';
import Layout from '@/components/Layout';
import api from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DatePicker } from '@/components/ui/DatePicker';
import { Dialog } from '@/components/ui/Dialog';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { Search, Plus, Edit2, Trash2, Check, X, ShieldAlert } from 'lucide-react';

interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  profilePhotoUrl: string | null;
  departmentName: string;
  designationTitle: string;
  reportingManagerName: string | null;
  joiningDate: string;
  salary: number;
  skills: string | null;
  isActive: boolean;
}

interface Department {
  id: string;
  name: string;
}

interface Designation {
  id: string;
  title: string;
}

export default function Employees() {
  const { user: currentUser } = useSelector((state: RootState) => state.auth);
  const isHRorAdmin = currentUser?.role === 'SuperAdmin' || currentUser?.role === 'HRManager';
  const isSuperAdmin = currentUser?.role === 'SuperAdmin';

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Form Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);

  // Create Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [designationId, setDesignationId] = useState('');
  const [reportingManagerId, setReportingManagerId] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [salary, setSalary] = useState('');
  const [skills, setSkills] = useState('');

  // Edit Form State
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDepartmentId, setEditDepartmentId] = useState('');
  const [editDesignationId, setEditDesignationId] = useState('');
  const [editReportingManagerId, setEditReportingManagerId] = useState('');
  const [editSalary, setEditSalary] = useState('');
  const [editSkills, setEditSkills] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (search) params.search = search;
      if (deptFilter) params.departmentId = deptFilter;
      if (statusFilter) params.isActive = statusFilter === 'active';

      const response = await api.get('/employees', { params });
      setEmployees(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLookups = async () => {
    try {
      const [depts, desigs] = await Promise.all([
        api.get('/departments'),
        api.get('/designations')
      ]);
      setDepartments(depts.data);
      setDesignations(desigs.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [search, deptFilter, statusFilter]);

  useEffect(() => {
    fetchLookups();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const payload = {
      email,
      password,
      firstName,
      lastName,
      phone: phone || null,
      departmentId,
      designationId,
      reportingManagerId: reportingManagerId || null,
      joiningDate: joiningDate || new Date().toISOString(),
      salary: parseFloat(salary) || 0,
      skills: skills || null
    };

    try {
      await api.post('/employees', payload);
      setIsCreateOpen(false);
      // Reset State
      setEmail(''); setPassword(''); setFirstName(''); setLastName(''); setPhone('');
      setDepartmentId(''); setDesignationId(''); setReportingManagerId('');
      setSalary(''); setSkills('');
      fetchEmployees();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to create employee profile.');
    }
  };

  const openEdit = (emp: Employee) => {
    setSelectedEmp(emp);
    setEditFirstName(emp.firstName);
    setEditLastName(emp.lastName);
    setEditPhone(emp.phone || '');
    // Wait, the API doesn't return departmentId directly in list but returns departmentName.
    // So we need to match names to lookup IDs, or default to first
    const dept = departments.find(d => d.name === emp.departmentName);
    const desig = designations.find(d => d.title === emp.designationTitle);
    setEditDepartmentId(dept?.id || '');
    setEditDesignationId(desig?.id || '');
    setEditReportingManagerId('');
    setEditSalary(emp.salary.toString());
    setEditSkills(emp.skills || '');
    setEditIsActive(emp.isActive);
    setIsEditOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmp) return;
    setFormError(null);

    const payload = {
      firstName: editFirstName,
      lastName: editLastName,
      phone: editPhone || null,
      departmentId: editDepartmentId,
      designationId: editDesignationId,
      reportingManagerId: editReportingManagerId || null,
      salary: parseFloat(editSalary) || 0,
      skills: editSkills || null,
      isActive: editIsActive
    };

    try {
      await api.put(`/employees/${selectedEmp.id}`, payload);
      setIsEditOpen(false);
      fetchEmployees();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to update employee profile.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee profile? This action is permanent.')) return;
    try {
      await api.delete(`/employees/${id}`);
      fetchEmployees();
    } catch (err) {
      console.error(err);
      alert('Failed to delete employee profile.');
    }
  };

  return (
    <Layout title="Employees Directory">
      <Head>
        <title>Employees | Workforce Portal</title>
      </Head>

      {/* Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code, name, email..."
              className="pl-9"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All Departments</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        {/* Add Employee Button (HR/Admin only) */}
        {isHRorAdmin && (
          <Button onClick={() => setIsCreateOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Employee
          </Button>
        )}
      </div>

      {/* Directory Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="flex h-40 w-full items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Designation</th>
                  <th className="px-6 py-4">Salary</th>
                  <th className="px-6 py-4">Status</th>
                  {isHRorAdmin && <th className="px-6 py-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={isHRorAdmin ? 7 : 6} className="px-6 py-10 text-center text-muted-foreground">
                      No employees found matching the criteria.
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-muted/30">
                      <td className="px-6 py-4 font-mono font-semibold text-primary">{emp.employeeCode}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{emp.firstName} {emp.lastName}</span>
                          <span className="text-xs text-muted-foreground">{emp.email}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">{emp.departmentName}</td>
                      <td className="px-6 py-4">{emp.designationTitle}</td>
                      <td className="px-6 py-4">${emp.salary.toLocaleString()}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          emp.isActive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                        }`}>
                          {emp.isActive ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      {isHRorAdmin && (
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button onClick={() => openEdit(emp)} size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            {isSuperAdmin && (
                              <Button onClick={() => handleDelete(emp.id)} size="icon" variant="ghost" className="h-8 w-8 text-red-500 hover:bg-red-500/10">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* CREATE MODAL */}
      <Dialog isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Add New Employee">
        {formError && (
          <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400">
            {formError}
          </div>
        )}
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">First Name</label>
              <Input required value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Jane" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Name</label>
              <Input required value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Doe" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</label>
              <Input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="jane@company.com" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Password</label>
              <Input required type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Secret123!" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Phone</label>
              <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="1234567890" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Salary</label>
              <Input type="number" required value={salary} onChange={e => setSalary(e.target.value)} placeholder="75000" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Department</label>
              <select
                required
                value={departmentId}
                onChange={e => setDepartmentId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select...</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Designation</label>
              <select
                required
                value={designationId}
                onChange={e => setDesignationId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select...</option>
                {designations.map(d => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Skills (Comma Separated)</label>
            <Input value={skills} onChange={e => setSkills(e.target.value)} placeholder="React, NextJS, TypeScript" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Joining Date</label>
            <DatePicker value={joiningDate} onChange={e => setJoiningDate(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create</Button>
          </div>
        </form>
      </Dialog>

      {/* EDIT MODAL */}
      <Dialog isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title={`Edit Employee: ${selectedEmp?.employeeCode}`}>
        {formError && (
          <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-400">
            {formError}
          </div>
        )}
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">First Name</label>
              <Input required value={editFirstName} onChange={e => setEditFirstName(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Name</label>
              <Input required value={editLastName} onChange={e => setEditLastName(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Phone</label>
              <Input value={editPhone} onChange={e => setEditPhone(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Salary</label>
              <Input type="number" required value={editSalary} onChange={e => setEditSalary(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Department</label>
              <select
                required
                value={editDepartmentId}
                onChange={e => setEditDepartmentId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select...</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Designation</label>
              <select
                required
                value={editDesignationId}
                onChange={e => setEditDesignationId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select...</option>
                {designations.map(d => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Skills (Comma Separated)</label>
            <Input value={editSkills} onChange={e => setEditSkills(e.target.value)} />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="editIsActive"
              checked={editIsActive}
              onChange={e => setEditIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <label htmlFor="editIsActive" className="text-sm font-semibold text-foreground">Is Active Account</label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Dialog>
    </Layout>
  );
}
