import { createBrowserRouter, Navigate } from 'react-router-dom';
import { guestLoader, protectedLoader } from '@fe/app/router/loader/auth.loaders';
import AppLayout from '@fe/app/layout/AppLayout';
import { ROUTES } from '@fe/app/router/routes';
import { PatientsList } from '@fe/app/pages/Dashboard/Patients/PatientsList';
import { PatientCreate } from '@fe/app/pages/Dashboard/Patients/PatientCreate';
import { PatientDetails } from '@fe/app/pages/Dashboard/Patients/PatientDetails';
import { patientLoader } from '@fe/app/router/loader/patients.loaders';
import { PatientEdit } from '@fe/app/pages/Dashboard/Patients/PatientEdit';
import { ItemsList } from '@fe/app/pages/Dashboard/Items/ItemsList';
import { ItemListCreate } from '@fe/app/pages/Dashboard/Items/list/ItemListCreate';
import { ItemListEdit } from '@fe/app/pages/Dashboard/Items/list/ItemListEdit';
import { Profile } from '@fe/app/pages/Dashboard/Profile/Profile';
import SignIn from '@fe/app/pages/AuthPages/SignIn';
import SignUp from '@fe/app/pages/AuthPages/SignUp';
import RequestResetPassword from '@fe/app/pages/AuthPages/RequestResetPassword';
import ResetPassword from '@fe/app/pages/AuthPages/ResetPassword';
import ConfirmEmailChange from '@fe/app/pages/AuthPages/ConfirmEmailChange';
import NotFound from '@fe/app/pages/OtherPage/NotFound';

import { itemLoader } from '@fe/app/router/loader/items.loaders';
import { ItemTextCreate } from '@fe/app/pages/Dashboard/Items/text/ItemTextCreate';
import { ItemTextEdit } from '@fe/app/pages/Dashboard/Items/text/ItemTextEdit';
import { ItemInputCreate } from '@fe/app/pages/Dashboard/Items/input/ItemInputCreate';
import { ItemInputEdit } from '@fe/app/pages/Dashboard/Items/input/ItemInputEdit';
import { ItemPickerCreate } from '@fe/app/pages/Dashboard/Items/picker/ItemPickerCreate';
import { ItemPickerEdit } from '@fe/app/pages/Dashboard/Items/picker/ItemPickerEdit';
import { ItemFatherCreate } from '@fe/app/pages/Dashboard/Items/father/ItemFatherCreate';
import { ItemFatherEdit } from '@fe/app/pages/Dashboard/Items/father/ItemFatherEdit';
import { PatientVisitDetails } from '@fe/app/pages/Dashboard/Patients/Visits/PatientVisitDetails';
import { visitLoader } from '@fe/app/router/loader/visits.loaders';
import { DrugsList } from '@fe/app/pages/Dashboard/Drugs/DrugsList';
import { DrugCreate } from '@fe/app/pages/Dashboard/Drugs/DrugCreate';
import { DrugEdit } from '@fe/app/pages/Dashboard/Drugs/DrugEdit';
import { drugLoader } from '@fe/app/router/loader/drugs.loaders';
import { LogsList } from '@fe/app/pages/Dashboard/Logs/LogsList';
import { AiAssistant } from '@fe/app/pages/Dashboard/AiAssistant/AiAssistant';
import { TreatmentTypesList } from '@fe/app/pages/Dashboard/TreatmentTypes/TreatmentTypesList';
import { TreatmentTypeCreate } from '@fe/app/pages/Dashboard/TreatmentTypes/TreatmentTypeCreate';
import { TreatmentTypeEdit } from '@fe/app/pages/Dashboard/TreatmentTypes/TreatmentTypeEdit';
import { DiagnosticTypesList } from '@fe/app/pages/Dashboard/DiagnosticTypes/DiagnosticTypesList';
import { DiagnosticTypeCreate } from '@fe/app/pages/Dashboard/DiagnosticTypes/DiagnosticTypeCreate';
import { DiagnosticTypeEdit } from '@fe/app/pages/Dashboard/DiagnosticTypes/DiagnosticTypeEdit';
import { AiAssistantTwo } from '@fe/app/pages/Dashboard/AiAssistantTwo/AiAssistantTwo';
import { CalendarPage } from '@fe/app/pages/Dashboard/Calendar/CalendarPage';
import { TherapeuticPlanPage } from '@fe/app/pages/Dashboard/Calendar/TherapeuticPlanPage';
import { AuditPage } from '@fe/app/pages/Dashboard/Audit/AuditPage';

export const router = createBrowserRouter(
  [
    { path: ROUTES.CONFIRM_EMAIL, element: <ConfirmEmailChange /> },
    {
      loader: protectedLoader,
      element: <AppLayout />,
      children: [
        { path: '/', element: <Navigate to={ROUTES.DASHBOARD} replace /> },
        { path: ROUTES.DASHBOARD, element: <Navigate to={ROUTES.PATIENTS} replace /> },

        { path: ROUTES.PROFILE, element: <Profile /> },

        { path: ROUTES.PATIENTS, element: <PatientsList /> },
        { path: `${ROUTES.PATIENTS}/create`, element: <PatientCreate /> },

        {
          path: `${ROUTES.PATIENTS}/edit/:id`,
          loader: patientLoader,
          element: <PatientEdit />,
        },
        {
          path: `${ROUTES.PATIENTS}/:id`,
          loader: patientLoader,
          element: <PatientDetails />,
        },
        {
          path: `${ROUTES.PATIENTS}/:patientId/visits/:visitId`,
          loader: visitLoader,
          element: <PatientVisitDetails />,
        },

        { path: ROUTES.ITEMS, element: <ItemsList /> },

        { path: `${ROUTES.ITEMS}/create/list`, element: <ItemListCreate /> },
        {
          path: `${ROUTES.ITEMS}/edit/list/:id`,
          loader: itemLoader,
          element: <ItemListEdit />,
        },

        { path: `${ROUTES.ITEMS}/create/text`, element: <ItemTextCreate /> },
        {
          path: `${ROUTES.ITEMS}/edit/text/:id`,
          loader: itemLoader,
          element: <ItemTextEdit />,
        },

        { path: `${ROUTES.ITEMS}/create/input`, element: <ItemInputCreate /> },
        {
          path: `${ROUTES.ITEMS}/edit/input/:id`,
          loader: itemLoader,
          element: <ItemInputEdit />,
        },

        { path: `${ROUTES.ITEMS}/create/picker`, element: <ItemPickerCreate /> },
        {
          path: `${ROUTES.ITEMS}/edit/picker/:id`,
          loader: itemLoader,
          element: <ItemPickerEdit />,
        },

        { path: `${ROUTES.ITEMS}/create/father`, element: <ItemFatherCreate /> },
        {
          path: `${ROUTES.ITEMS}/edit/father/:id`,
          loader: itemLoader,
          element: <ItemFatherEdit />,
        },

        { path: ROUTES.DRUGS, element: <DrugsList /> },
        { path: `${ROUTES.DRUGS}/create`, element: <DrugCreate /> },
        {
          path: `${ROUTES.DRUGS}/edit/:id`,
          loader: drugLoader,
          element: <DrugEdit />,
        },

        { path: ROUTES.LOGS, element: <LogsList /> },
        { path: ROUTES.AI_ASSISTANT, element: <AiAssistant /> },
        { path: ROUTES.AI_ASSISTANT_TWO, element: <AiAssistantTwo /> },

        { path: ROUTES.TREATMENT_TYPES, element: <TreatmentTypesList /> },
        { path: `${ROUTES.TREATMENT_TYPES}/create`, element: <TreatmentTypeCreate /> },
        { path: `${ROUTES.TREATMENT_TYPES}/edit/:id`, element: <TreatmentTypeEdit /> },

        { path: ROUTES.DIAGNOSTIC_TYPES, element: <DiagnosticTypesList /> },
        { path: `${ROUTES.DIAGNOSTIC_TYPES}/create`, element: <DiagnosticTypeCreate /> },
        { path: `${ROUTES.DIAGNOSTIC_TYPES}/edit/:id`, element: <DiagnosticTypeEdit /> },

        { path: ROUTES.CALENDAR, element: <CalendarPage /> },
        { path: ROUTES.CALENDAR_NEW_PLAN, element: <TherapeuticPlanPage /> },
        { path: ROUTES.AUDIT, element: <AuditPage /> },
      ],
    },

    {
      loader: guestLoader,
      children: [
        { path: ROUTES.SIGNIN, element: <SignIn /> },
        { path: ROUTES.SIGNUP, element: <SignUp /> },
        { path: ROUTES.RESET_PASSWORD, element: <RequestResetPassword /> },
        { path: ROUTES.RESET, element: <ResetPassword /> },
      ],
    },

    { path: '*', element: <NotFound /> },
  ],
  {
    future: {
      v7_relativeSplatPath: true,
    },
  },
);
