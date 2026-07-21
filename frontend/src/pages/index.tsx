import { useEffect, useState } from 'react';
import Head from 'next/head';
import Layout from '@/components/Layout';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import AdminDashboard from '@/components/dashboard/AdminDashboard';
import EmployeeDashboard from '@/components/dashboard/EmployeeDashboard';

export default function Home() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Layout title="Dashboard">
        <div className="flex h-[60vh] w-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      </Layout>
    );
  }

  const isAdminOrManager = user?.role === 'SuperAdmin' || user?.role === 'HRManager' || user?.role === 'ProjectManager' || user?.role === 'Admin' || user?.role === 'Manager';

  return (
    <>
      <Head>
        <title>Dashboard | WorkDesk</title>
      </Head>
      <Layout title="Dashboard">
        {isAdminOrManager ? <AdminDashboard /> : <EmployeeDashboard />}
      </Layout>
    </>
  );
}
