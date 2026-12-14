/* Renders real routes in expo-router's in-memory router over a test mock store, with the toast host mounted. */
import '@/i18n';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentType } from 'react';
import { Text, View } from 'react-native';
import { renderRouter } from 'expo-router/testing-library';

import { ToastHost } from '@/components/ui';
import { WelcomeScreen } from '@/features/onboarding/screens/G01-Welcome';
import { SignInScreen } from '@/features/onboarding/screens/G02-SignIn';
import { OtpScreen } from '@/features/onboarding/screens/G03-Otp';
import { SetupClassScreen } from '@/features/onboarding/screens/G04-SetupClass';
import { SetupUpiScreen } from '@/features/onboarding/screens/G05-SetupUpi';
import { SetupBatchScreen } from '@/features/onboarding/screens/G06-SetupBatch';
import { SetupStudentsScreen } from '@/features/onboarding/screens/G07-SetupStudents';
import { LaunchRouter } from '@/features/onboarding/screens/G00-Launch';
import { HomeScreen } from '@/features/fees/screens/G08-Home';
import { ConfirmPaymentScreen } from '@/features/fees/screens/G09-ConfirmPayment';
import { SendRemindersScreen } from '@/features/fees/screens/G10-SendReminders';
import { RecordPaymentScreen } from '@/features/fees/screens/G11-RecordPayment';
import { ReceiptScreen } from '@/features/fees/screens/G12-Receipt';
import { ReportScreen } from '@/features/fees/screens/G13-Report';
import { NotificationsScreen } from '@/features/fees/screens/G14-Notifications';
import { StudentsScreen } from '@/features/students/screens/G16-Students';
import { AddStudentScreen, EditStudentScreen } from '@/features/students/screens/G17-AddStudent';
import { ImportContactsScreen } from '@/features/students/screens/G18-ImportContacts';
import { StudentDetailScreen } from '@/features/students/screens/G19-StudentDetail';
import { BatchesScreen } from '@/features/students/screens/G20-Batches';
import { AddBatchScreen, EditBatchScreen } from '@/features/students/screens/G21-AddBatch';
import { AttendanceScreen } from '@/features/attendance/screens/G22-Attendance';
import { PaywallScreen } from '@/features/monetization/screens/G33-Paywall';
import { PlanLimitScreen } from '@/features/monetization/screens/G34-PlanLimit';
import { ProWelcomeScreen } from '@/features/monetization/screens/G36-ProWelcome';
import { ManagePlanScreen } from '@/features/monetization/screens/G37-ManagePlan';
import { ProfileScreen } from '@/features/profile/screens/G27-Profile';
import { EditProfileScreen } from '@/features/profile/screens/G28-EditProfile';
import { ReminderSettingsScreen } from '@/features/profile/screens/G29-ReminderSettings';
import { TemplateEditorScreen } from '@/features/profile/screens/G30-TemplateEditor';
import { TemplatesScreen } from '@/features/profile/screens/G30-Templates';
import { LanguageScreen } from '@/features/profile/screens/G31-Language';
import { HelpScreen } from '@/features/profile/screens/G32-Help';
import { CalendarScreen } from '@/features/calendar/screens/G23-Calendar';
import { AddCalendarItemScreen } from '@/features/calendar/screens/G24-AddCalendarItem';
import { ClassChangeScreen } from '@/features/calendar/screens/G26-ClassChange';
import { LocaleSync } from '@/providers/LocaleSync';
import { createMockRepositories, createMockStore, type MockStore } from '@/repositories/mock';
import { RepositoryProvider } from '@/repositories/RepositoryProvider';
import { useToast } from '@/stores/toast';

export const Stub = (name: string) =>
  function StubScreen() {
    return <Text>{`STUB ${name}`}</Text>;
  };

export const ROUTES: Record<string, ComponentType> = {
  index: LaunchRouter,
  '(onboarding)/welcome': WelcomeScreen,
  '(onboarding)/sign-in': SignInScreen,
  '(onboarding)/otp': OtpScreen,
  '(onboarding)/class': SetupClassScreen,
  '(onboarding)/upi': SetupUpiScreen,
  '(onboarding)/batch': SetupBatchScreen,
  '(onboarding)/students': SetupStudentsScreen,
  '(tabs)/home': HomeScreen,
  '(tabs)/students': StudentsScreen,
  '(tabs)/attendance': AttendanceScreen,
  '(tabs)/calendar': CalendarScreen,
  '(tabs)/profile': ProfileScreen,
  'settings/profile': EditProfileScreen,
  'settings/reminders': ReminderSettingsScreen,
  'settings/templates/index': TemplatesScreen,
  'settings/templates/[kind]': TemplateEditorScreen,
  'settings/language': LanguageScreen,
  'settings/help': HelpScreen,
  paywall: PaywallScreen,
  'pro-welcome': ProWelcomeScreen,
  'manage-plan': ManagePlanScreen,
  'plan-limit': PlanLimitScreen,
  'calendar/new': AddCalendarItemScreen,
  'class-change': ClassChangeScreen,
  'confirm-payment/[dueId]': ConfirmPaymentScreen,
  reminders: SendRemindersScreen,
  'record-payment/[dueId]': RecordPaymentScreen,
  'receipt/[paymentId]': ReceiptScreen,
  report: ReportScreen,
  notifications: NotificationsScreen,
  'batches/index': BatchesScreen,
  'batches/new': AddBatchScreen,
  'batches/[id]': EditBatchScreen,
  'import-contacts': ImportContactsScreen,
  'student/new': AddStudentScreen,
  'student/[id]/edit': EditStudentScreen,
  'student/[id]/index': StudentDetailScreen,
  'debug/index': Stub('debug'),
};

export async function renderApp(opts: { store?: MockStore; initialUrl?: string; routes?: Record<string, ComponentType> } = {}) {
  const store = opts.store ?? createMockStore();
  const repos = createMockRepositories(store);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } });
  useToast.getState().hide();
  const result = await renderRouter(
    { ...ROUTES, ...opts.routes },
    {
      initialUrl: opts.initialUrl ?? '/',
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <RepositoryProvider repos={repos}>
            <LocaleSync />
            <View style={{ flex: 1 }}>
              {children}
              <ToastHost />
            </View>
          </RepositoryProvider>
        </QueryClientProvider>
      ),
    },
  );
  return { ...result, store, repos, queryClient };
}
