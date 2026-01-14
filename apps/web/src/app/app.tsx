import { Routes, Route, Navigate } from 'react-router-dom';
import SignIn from './pages/AuthPages/SignIn';
import SignUp from './pages/AuthPages/SignUp';
import NotFound from './pages/OtherPage/NotFound';
import UserProfiles from './pages/UserProfiles';
import Videos from './pages/UiElements/Videos';
import Images from './pages/UiElements/Images';
import Alerts from './pages/UiElements/Alerts';
import Badges from './pages/UiElements/Badges';
import Avatars from './pages/UiElements/Avatars';
import Buttons from './pages/UiElements/Buttons';
import LineChart from './pages/Charts/LineChart';
import BarChart from './pages/Charts/BarChart';
import Calendar from './pages/Calendar';
import BasicTables from './pages/Tables/BasicTables';
import FormElements from './pages/Forms/FormElements';
import Blank from './pages/Blank';
import AppLayout from './layout/AppLayout';
import { ScrollToTop } from './components/common/ScrollToTop';
// import Home from './pages/Dashboard/Home';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './auth/guards/ProtectedRoute';
import GuestRoute from './auth/guards/GuestRoute';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './api/http/queryClient';
import RequestResetPassword from './pages/AuthPages/RequestResetPassword';
import ResetPassword from './pages/AuthPages/ResetPassword';
import { PatientsList } from './pages/Dashboard/Patients/PatientsList';
import { PatientCreate } from './pages/Dashboard/Patients/PatientCreate';
import { PatientEdit } from './pages/Dashboard/Patients/PatientEdit';
import { ROUTES } from './routes/routes';
import { ItemsList } from './pages/Dashboard/Items/list/ItemsList';
import { ItemListCreate } from '@fe/app/pages/Dashboard/Items/list/ItemListCreate';
import { ItemListEdit } from '@fe/app/pages/Dashboard/Items/list/ItemListEdit';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ScrollToTop />
      <AuthProvider>
        <Routes>
          {/* Dashboard protetta */}
          <Route element={<ProtectedRoute />}>
            {/* Dashboard Layout */}
            <Route element={<AppLayout />}>
              <Route index path="/" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
              <Route index path="/dashboard" element={<Navigate to={ROUTES.PATIENTS} replace />} />

              {/*<Route index path="/dashboard" element={<Home />} />*/}
              <Route index path={ROUTES.PATIENTS} element={<PatientsList />} />
              <Route index path={`${ROUTES.PATIENTS}/create`} element={<PatientCreate />} />
              <Route index path={`${ROUTES.PATIENTS}/edit/:id`} element={<PatientEdit />} />
              <Route path={ROUTES.ITEMS} element={<ItemsList />} />
              <Route path={`${ROUTES.ITEMS}/create/list`} element={<ItemListCreate />} />
              <Route path={`${ROUTES.ITEMS}/edit/list/:id`} element={<ItemListEdit />} />

              {/* Others Page */}
              <Route path={ROUTES.PROFILE} element={<UserProfiles />} />
              <Route path={ROUTES.CALENDAR} element={<Calendar />} />

              <Route path="/blank" element={<Blank />} />

              {/* Forms */}
              <Route path="/form-elements" element={<FormElements />} />

              {/* Tables */}
              <Route path="/basic-tables" element={<BasicTables />} />

              {/* Ui Elements */}
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/avatars" element={<Avatars />} />
              <Route path="/badge" element={<Badges />} />
              <Route path="/buttons" element={<Buttons />} />
              <Route path="/images" element={<Images />} />
              <Route path="/videos" element={<Videos />} />

              {/* Charts */}
              <Route path="/line-chart" element={<LineChart />} />
              <Route path="/bar-chart" element={<BarChart />} />
            </Route>
          </Route>

          {/* Auth solo per ospiti */}
          <Route element={<GuestRoute />}>
            {/* Auth Layout */}
            <Route path={ROUTES.SIGNIN} element={<SignIn />} />
            <Route path={ROUTES.SIGNUP} element={<SignUp />} />
            <Route path={ROUTES.RESET_PASSWORD} element={<RequestResetPassword />} />
            <Route path={ROUTES.RESET} element={<ResetPassword />} />
          </Route>

          {/* Fallback Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </QueryClientProvider>
  );
}
