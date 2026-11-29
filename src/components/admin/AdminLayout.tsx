import { Outlet } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

const AdminLayout = () => {
  return (
    <div className="flex min-h-screen bg-slate-100">
      <AdminSidebar />

      <main className="min-w-0 flex-1 overflow-x-hidden p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;