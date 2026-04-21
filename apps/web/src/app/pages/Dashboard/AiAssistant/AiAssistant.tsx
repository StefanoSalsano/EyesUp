import PageMeta from '@fe/app/components/common/PageMeta';
import { useTranslation } from 'react-i18next';

export function AiAssistant() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col -m-4 md:-m-6 h-[calc(100vh-80px)] overflow-hidden">
      <PageMeta title="EyesUP - AI Assistant" description={t('sideBar:aiAssistant')} />

      <div className="flex-1 w-full h-full">
        <iframe
          src="https://rag1.tti.unipa.it"
          className="h-full w-full border-0"
          title="AI Assistant"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        ></iframe>
      </div>
    </div>
  );
}
