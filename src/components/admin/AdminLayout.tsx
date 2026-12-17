import { Outlet } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

const AdminLayout = () => {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">

      {/* Fixed sidebar */}
      <div className="h-full shrink-0">
        <AdminSidebar />
      </div>

      {/* Scrollable main content */}
      <main className="h-full min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8">
        <Outlet />
      </main>

    </div>
  );
};

export default AdminLayout;