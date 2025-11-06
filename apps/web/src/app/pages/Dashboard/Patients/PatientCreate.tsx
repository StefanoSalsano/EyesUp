import { PatientForm } from '../../../components/form/PatientForm';

export function PatientCreate () {

  const onSubmit = () => {
    console.log('onSubmit');
  };

  return (
    <div>
      <PatientForm mode={'create'} onSubmit={onSubmit} />
    </div>);
}
