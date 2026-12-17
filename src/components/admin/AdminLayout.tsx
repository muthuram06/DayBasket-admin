import { Outlet } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

const AdminLayout = () => {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">

      {/* Fixed sidebar */}
      <div className="h-full shrink-0">
        <AdminSidebar />
      </div>

      {/* Main content */}
      <main className="admin-main-scroll h-full min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 p-4 md:p-6 lg:p-8">
        <Outlet />
      </main>

    </div>
  );
};

export default AdminLayout;