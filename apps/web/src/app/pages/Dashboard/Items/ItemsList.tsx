import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import ItemsTables from '@fe/app/components/tables/ItemsTable/ItemsTables';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';
import { useItemTree } from '@fe/app/hooks/useItemTree';
import Button from '@fe/app/components/ui/button/Button';
import { Dropdown } from '@fe/app/components/ui/dropdown/Dropdown';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListIcon } from '@fe/app/icons';
import { ROUTES } from '@fe/app/routes/routes';

export function ItemsList() {
  const [isOpen, setIsOpen] = useState(false);
  const { data, error, isLoading, refetch } = useItemTree(1);
  const navigate = useNavigate();
  const { t } = useTranslation();

  function toggleDropdown() {
    setIsOpen(!isOpen);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  const onListClick = () => {
    navigate(`${ROUTES.ITEMS}/create/list`);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="mb-4 text-xl font-semibold">{t('items:page.label')}</h1>
        <SkeletonList />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-xl font-semibold">{t('items:page.label')}</h1>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="font-medium text-red-700">{t('error')}</p>
          <p className="mt-1 text-sm text-red-700/80">{String(error.message ?? t('error'))}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 inline-flex items-center rounded-md border px-3 py-1.5 text-sm hover:bg-red-100"
          >
            {t('retry')}
          </button>
        </div>
      </div>
    );
  }

  if (!data || !data.items.length) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-xl font-semibold">{t('items:page.label')}</h1>
        <p className="font-medium">{t('items:page.empty')}</p>
      </div>
    );
  }

  return (
    <>
      <PageMeta title="EyesUP" description={t('items:page.list')} />
      <PageBreadcrumb pageTitle={t('items:page.label')} />
      <div className="space-y-6">
        <div className="flex justify-end">
          <div className="relative">
            <Button
              variant={'primary'}
              onClick={toggleDropdown}
              className="dropdown-toggle flex items-center text-gray-700 dark:text-gray-400"
            >
              <span className="text-theme-sm mr-1 block font-medium">{t('items:page.addCta')}</span>
              <svg
                className={`stroke-gray-500 transition-transform duration-200 dark:stroke-gray-400 ${
                  isOpen ? 'rotate-180' : ''
                }`}
                width="18"
                height="20"
                viewBox="0 0 18 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Button>

            <Dropdown
              isOpen={isOpen}
              onClose={closeDropdown}
              className="shadow-theme-lg dark:bg-gray-dark absolute right-0 mt-[17px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800"
            >
              <div
                className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
                onClick={onListClick}
              >
                <ListIcon className={'text-2xl'} />
                {t('items:types.list')}
              </div>
            </Dropdown>
          </div>
        </div>
        <ItemsTables items={data.items} />
      </div>
    </>
  );
}
