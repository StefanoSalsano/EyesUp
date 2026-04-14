import { User } from '@fe/app/hooks/useMe';

export function ProfileMetaCard({ user }: { user: User | undefined }) {
  const userName = user?.name || 'User';
  const userSurname = user?.surname || '';
  const fullName = `${userName} ${userSurname}`;
  // Split name by spaces and grab up to first two initials
  const nameParts = userName.trim().split(' ');
  const surnameParts = userSurname.trim().split(' ');
  const initialName =
    nameParts.length > 1
      ? (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase()
      : userName.charAt(0).toUpperCase();

  const initial: string = initialName + surnameParts[0].charAt(0).toUpperCase();

  return (
    <div className="rounded-2xl border border-gray-200 p-5 lg:p-6 dark:border-gray-800">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex w-full flex-col items-center gap-6 xl:flex-row">
          <div className="bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full text-3xl font-semibold shadow-sm">
            {user?.avatar ? (
              <img src={user.avatar} alt="user" className="h-full w-full object-cover" />
            ) : (
              <span>{initial}</span>
            )}
          </div>
          <div className="order-3 xl:order-2">
            <h4 className="mb-2 text-center text-lg font-semibold text-gray-800 xl:text-left dark:text-white/90">
              {fullName || '...'}
            </h4>
            <div className="flex flex-col items-center gap-1 text-center xl:flex-row xl:gap-3 xl:text-left">
              <p className="text-sm text-gray-500 capitalize dark:text-gray-400">{user?.role}</p>
              <div className="hidden h-3.5 w-px bg-gray-300 xl:block dark:bg-gray-700"></div>
              <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
