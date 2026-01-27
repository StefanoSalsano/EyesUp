import { createBrowserRouter, Navigate } from 'react-router-dom';
import { guestLoader, protectedLoader } from '@fe/app/router/loader/auth.loaders';
import AppLayout from '@fe/app/layout/AppLayout';
import { ROUTES } from '@fe/app/router/routes';
import { PatientsList } from '@fe/app/pages/Dashboard/Patients/PatientsList';
import { PatientCreate } from '@fe/app/pages/Dashboard/Patients/PatientCreate';
import { patientEditLoader } from '@fe/app/router/loader/patients.loaders';
import { PatientEdit } from '@fe/app/pages/Dashboard/Patients/PatientEdit';
import { ItemsList } from '@fe/app/pages/Dashboard/Items/ItemsList';
import { ItemListCreate } from '@fe/app/pages/Dashboard/Items/list/ItemListCreate';
import { ItemListEdit } from '@fe/app/pages/Dashboard/Items/list/ItemListEdit';
import SignIn from '@fe/app/pages/AuthPages/SignIn';
import SignUp from '@fe/app/pages/AuthPages/SignUp';
import RequestResetPassword from '@fe/app/pages/AuthPages/RequestResetPassword';
import ResetPassword from '@fe/app/pages/AuthPages/ResetPassword';
import NotFound from '@fe/app/pages/OtherPage/NotFound';
import { itemEditLoader } from '@fe/app/router/loader/items.loaders';
import { ItemTextCreate } from '@fe/app/pages/Dashboard/Items/text/ItemTextCreate';
import { ItemTextEdit } from '@fe/app/pages/Dashboard/Items/text/ItemTextEdit';
import { ItemInputCreate } from '@fe/app/pages/Dashboard/Items/input/ItemInputCreate';
import { ItemInputEdit } from '@fe/app/pages/Dashboard/Items/input/ItemInputEdit';
import { ItemPickerCreate } from '@fe/app/pages/Dashboard/Items/picker/ItemPickerCreate';
import { ItemPickerEdit } from '@fe/app/pages/Dashboard/Items/picker/ItemPickerEdit';
import { ItemFatherCreate } from '@fe/app/pages/Dashboard/Items/father/ItemFatherCreate';
import { ItemFatherEdit } from '@fe/app/pages/Dashboard/Items/father/ItemFatherEdit';

export const router = createBrowserRouter([
  {
    loader: protectedLoader,
    element: <AppLayout />,
    children: [
      { path: '/', element: <Navigate to={ROUTES.DASHBOARD} replace /> },
      { path: '/dashboard', element: <Navigate to={ROUTES.PATIENTS} replace /> },

      { path: ROUTES.PATIENTS, element: <PatientsList /> },
      { path: `${ROUTES.PATIENTS}/create`, element: <PatientCreate /> },

      {
        path: `${ROUTES.PATIENTS}/edit/:id`,
        loader: patientEditLoader,
        element: <PatientEdit />,
      },

      { path: ROUTES.ITEMS, element: <ItemsList /> },

      { path: `${ROUTES.ITEMS}/create/list`, element: <ItemListCreate /> },
      {
        path: `${ROUTES.ITEMS}/edit/list/:id`,
        loader: itemEditLoader,
        element: <ItemListEdit />,
      },

      { path: `${ROUTES.ITEMS}/create/text`, element: <ItemTextCreate /> },
      {
        path: `${ROUTES.ITEMS}/edit/text/:id`,
        loader: itemEditLoader,
        element: <ItemTextEdit />,
      },

      { path: `${ROUTES.ITEMS}/create/input`, element: <ItemInputCreate /> },
      {
        path: `${ROUTES.ITEMS}/edit/input/:id`,
        loader: itemEditLoader,
        element: <ItemInputEdit />,
      },

      { path: `${ROUTES.ITEMS}/create/picker`, element: <ItemPickerCreate /> },
      {
        path: `${ROUTES.ITEMS}/edit/picker/:id`,
        loader: itemEditLoader,
        element: <ItemPickerEdit />
      },

      { path: `${ROUTES.ITEMS}/create/father`, element: <ItemFatherCreate /> },
      {
        path: `${ROUTES.ITEMS}/edit/father/:id`,
        loader: itemEditLoader,
        element: <ItemFatherEdit />
      },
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
]);
