import { Outlet } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

const AdminLayout = () => {
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-100">
      {/* Sidebar stays fixed */}
      <AdminSidebar />

      {/* Only the right content scrolls */}
      <main className="h-full min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;