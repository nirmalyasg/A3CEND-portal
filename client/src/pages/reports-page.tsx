import CustomReportsManagement from '@/components/reports/CustomReportsManagement';
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";

const ReportsPage: React.FC = () => {
  return (
    <ModernDashboardLayout>
      <div className="container mx-auto p-6 max-w-7xl">
        <CustomReportsManagement />
      </div>
    </ModernDashboardLayout>
  );
};

export default ReportsPage;