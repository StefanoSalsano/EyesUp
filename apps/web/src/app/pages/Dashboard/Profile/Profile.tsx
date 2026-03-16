import PageMeta from '../../../components/common/PageMeta';
import { useTranslation } from 'react-i18next';
import { useMe, User } from '@fe/app/hooks/useMe';
import { ProfileMetaCard } from './ProfileMetaCard';
import { ProfileInfoCard } from './ProfileInfoCard';
import { ProfilePasswordCard } from './ProfilePasswordCard';

export function Profile() {
  const { t } = useTranslation('profile');
  const { data: user } = useMe();

  return (
    <>
      <PageMeta title={t('title')} description={t('description')} />

      <div className="mx-auto">
        <div className="mb-6">
          <h2 className="text-title-md2 font-semibold text-gray-800 dark:text-white/90">{t('pageTitle')}</h2>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
          <h3 className="mb-5 text-lg font-semibold text-gray-800 lg:mb-7 dark:text-white/90">
            {t('pageTitle', 'Profile')}
          </h3>
          <div className="space-y-6">
            <ProfileMetaCard user={user as User} />
            <ProfileInfoCard user={user as User} />
            <ProfilePasswordCard />
          </div>
        </div>
      </div>
    </>
  );
}

