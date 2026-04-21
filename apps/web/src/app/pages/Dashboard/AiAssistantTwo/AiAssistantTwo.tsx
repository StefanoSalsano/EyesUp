import PageMeta from '@fe/app/components/common/PageMeta';
import { useTranslation } from 'react-i18next';

export function AiAssistantTwo() {
  const { t } = useTranslation();

  return (
    <div className="-m-4 flex h-[calc(100vh-80px)] flex-col overflow-hidden md:-m-6">
      <PageMeta title="EyesUP - AI Assistant" description={t('sideBar:aiAssistant')} />

      <div className="h-full w-full flex-1">
        <iframe
          src="https://inest.tti.unipa.it/?token=demo-2026-sdfejok6554Ahy9dft"
          className="h-full w-full border-0"
          title="AI Assistant"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        ></iframe>
      </div>
    </div>
  );
}
