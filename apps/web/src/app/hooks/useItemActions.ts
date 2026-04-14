import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useModal } from './useModal';
import { deleteItemApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { ROUTES } from '@fe/app/router/routes';
import { ItemTreeNodeDto } from '@eyesup/contracts';

export function useItemActions(item: ItemTreeNodeDto, initialOpen = false) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(initialOpen);
  const { isOpen: isModalOpen, openModal, closeModal } = useModal();

  useEffect(() => {
    setOpen(initialOpen);
  }, [initialOpen]);

  const toggleOpen = () => setOpen((prev) => !prev);

  const handleDelete = async () => {
    try {
      await deleteItemApi(String(item.id));
      notifyHelper.success(t('items:delete.title'), t('items:delete.success'));
      closeModal();
      // Invalida useMe → il backend può aver forkato il template e aggiornato templateVersionId
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      // Invalida tutto il tree senza specificare la versione
      await queryClient.invalidateQueries({ queryKey: ['itemDefsTree'] });
      navigate(ROUTES.ITEMS);
    } catch (e: any) {
      console.error(e);
      let msg = t('items:delete.error');
      const backendMessage = e?.response?.data?.message;
      if (backendMessage) {
        msg = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      }
      notifyHelper.error(t('error'), msg);
    }
  };

  const handleEdit = (type: string) => {
    navigate(`${ROUTES.ITEMS}/edit/${type}/${item.id}`);
  };

  return {
    open,
    setOpen,
    toggleOpen,
    isModalOpen,
    openModal,
    closeModal,
    handleDelete,
    handleEdit,
  };
}
