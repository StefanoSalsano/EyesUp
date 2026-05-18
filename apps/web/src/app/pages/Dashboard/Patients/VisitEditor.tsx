import { useEffect, useRef, useState } from 'react';
import Button from '@fe/app/components/ui/button/Button';
import { useTranslation } from 'react-i18next';
import {
  createVisitApi,
  deleteVisitFileApi,
  getLatestTemplateApi,
  getVisitFilesApi,
  updateVisitApi,
} from '@fe/app/api/visits.api';
import { itemsTreeApi } from '@fe/app/api/items.api';
import { ItemTreeNodeDto, VisitFileResponseDto } from '@eyesup/contracts';
import { getStorageUrl } from '@fe/app/api/http/axios';
import { Modal } from '@fe/app/components/ui/modal';
import classNames from 'classnames';
import { EditorItemRenderer } from './VisitEditorComponents/EditorItemRenderer';
import { EditorItemList } from './VisitEditorComponents/EditorItemList';
import { ValidationErrors } from './VisitEditorComponents/types';
import { useDropzone } from 'react-dropzone';
import { useUploadStore } from '@fe/app/store/useUploadStore';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { useQueryClient } from '@tanstack/react-query';

interface VisitEditorProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  patientId: number;
  visitId?: string;
  initialValues?: Record<string, string | number | boolean>;
  template?: ItemTreeNodeDto[];
  initialNodeId?: number;
  status?: string;
}

/**
 * Scorre ricorsivamente il template tree e raccoglie keys e nodi mancanti per i ValueDef
 * marcati come isRequired === true che non hanno un valore compilato nei `values` correnti.
 *
 * Gestisce le chiavi composite usate dall'editor:
 *   - input/text/picker:  `${id}_${eye}`
 *   - checkbutton:        `${id}_${eye}_bool`  (EditorItemList.handleBoolChange)
 *   - checkbutton_year/text: `${id}_${eye}_bool` + `${id}_${eye}_text`
 *   - note:               `${id}_${eye}_text`
 */
export function getValidationErrors(
  nodes: ItemTreeNodeDto[],
  values: Record<string, string | number | boolean>,
): ValidationErrors {
  const missingValues: string[] = [];
  const missingNodes = new Set<number>();

  function isValueFilled(id: number, eye: string, type: string): boolean {
    const baseKey = `${id}_${eye}`;
    const boolKey = `${baseKey}_bool`;
    const textKey = `${baseKey}_text`;
    const t = type?.toLowerCase();

    if (t === 'checkbutton') {
      // If interacted, use boolKey, otherwise fallback to baseKey
      return values[boolKey] !== undefined ? values[boolKey] === true : values[baseKey] === true;
    }

    if (t === 'checkbutton_year' || t === 'checkbutton_text') {
      const isChecked = values[boolKey] !== undefined ? values[boolKey] === true : values[baseKey] === true;
      const text =
        values[textKey] !== undefined ? (values[textKey] as string) : (values[baseKey] as string) || '';
      return isChecked && text.trim() !== '';
    }

    if (t === 'note') {
      const text =
        values[textKey] !== undefined ? (values[textKey] as string) : (values[baseKey] as string) || '';
      return text.trim() !== '';
    }

    // input, text, picker, float, integer, ecc.
    const val = values[baseKey];
    return val !== undefined && val !== null && val !== '' && val !== false;
  }

  function walk(node: ItemTreeNodeDto, pathIds: number[]): boolean {
    const currentPath = [...pathIds, node.id];
    let nodeHasError = false;

    for (const valueDef of node.values ?? []) {
      if (!valueDef.isRequired) continue;

      const eyeScope = node.eyeScope;
      const eyes = eyeScope === 'double' ? ['left', 'right'] : ['none'];

      for (const eye of eyes) {
        if (!isValueFilled(valueDef.id, eye, valueDef.type)) {
          missingValues.push(`${valueDef.id}_${eye}`);
          nodeHasError = true;
        }
      }
    }

    for (const child of node.children ?? []) {
      if (walk(child, currentPath)) {
        nodeHasError = true;
      }
    }

    if (nodeHasError) {
      currentPath.forEach((id) => missingNodes.add(id));
      return true;
    }
    return false;
  }

  for (const root of nodes) {
    walk(root, []);
  }

  return {
    missingValues,
    missingNodes: Array.from(missingNodes),
  };
}

export function VisitEditor({
  isOpen,
  onClose,
  onSuccess,
  patientId,
  visitId,
  initialValues,
  template,
  initialNodeId,
  status = 'draft',
}: VisitEditorProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [tree, setTree] = useState<ItemTreeNodeDto[]>([]);
  const [loading, setLoading] = useState(false);
  // Store values as a flat map with composite keys
  const [values, setValues] = useState<Record<string, string | number | boolean>>({});
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({
    missingValues: [],
    missingNodes: [],
  });
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [navigationStack, setNavigationStack] = useState<ItemTreeNodeDto[]>([]);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Pending files for upload
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const startUpload = useUploadStore((state) => state.startUpload);

  // Existing files
  const [existingFiles, setExistingFiles] = useState<VisitFileResponseDto[]>([]);
  const [deletingFileIds, setDeletingFileIds] = useState<Set<number>>(new Set());

  const onDrop = (acceptedFiles: File[]) => {
    setPendingFiles((prev) => [...prev, ...acceptedFiles]);
    // Reset the input value to allow selecting the same file again if picked multiple times
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) input.value = '';
  };

  const removeFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingFile = async (fileId: number) => {
    if (!visitId) return;
    try {
      setDeletingFileIds((prev) => new Set(prev).add(fileId));
      await deleteVisitFileApi(visitId, fileId);
      setExistingFiles((prev) => prev.filter((f) => Number(f.id) !== fileId));
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
    } catch (error) {
      console.error('Failed to delete file', error);
    } finally {
      setDeletingFileIds((prev) => {
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    noClick: true, // We'll add a specific button for clicking
    noKeyboard: true,
  });

  // Current group is the last item in the stack
  const currentGroup = navigationStack.length > 0 ? navigationStack[navigationStack.length - 1] : null;

  // Keep refs pointing to latest prop values so we can read them inside effects
  // WITHOUT adding them as dependencies (prevents mid-session resets).
  const latestInitialValuesRef = useRef(initialValues);
  const latestTemplateRef = useRef(template);
  const latestVisitIdRef = useRef(visitId);
  latestInitialValuesRef.current = initialValues;
  latestTemplateRef.current = template;
  latestVisitIdRef.current = visitId;

  // Track previous isOpen to only initialize when the editor OPENS (false→true),
  // NOT on every render caused by parent re-renders.
  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = isOpen && !prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (!justOpened) return;

    // Read prop values from refs so the effect doesn't depend on their references.
    const iv = latestInitialValuesRef.current;
    const tmpl = latestTemplateRef.current;
    const vid = latestVisitIdRef.current;

    setHasScrolled(false);
    setSelectedGroupId(null);
    setNavigationStack([]);
    setValidationErrors({ missingValues: [], missingNodes: [] });

    if (tmpl) {
      setTree(tmpl);
    } else {
      setTree([]);
      loadTemplate();
    }

    setValues(iv ?? {});
    setPendingFiles([]);
    setExistingFiles([]);
    if (vid) {
      getVisitFilesApi(vid).then(setExistingFiles).catch(console.error);
    }
  }, [isOpen]); // ← ONLY isOpen — prevents mid-session resets on parent re-renders

  // Handle initial deep linking (initialNodeId)
  useEffect(() => {
    if (tree.length > 0 && initialNodeId) {
      const findPath = (
        nodes: ItemTreeNodeDto[],
        targetId: number,
        path: ItemTreeNodeDto[],
      ): ItemTreeNodeDto[] | null => {
        for (const node of nodes) {
          if (node.id === targetId) return [...path, node];
          if (node.children) {
            const found = findPath(node.children, targetId, [...path, node]);
            if (found) return found;
          }
        }
        return null;
      };

      const path = findPath(tree, initialNodeId, []);
      if (path && path.length > 0) {
        const contentNode = path[path.length - 1];
        // If the target is a group (father/list), open it directly.
        // If it's a leaf item, open its parent group.
        const isGroup = contentNode.type === 'father' || contentNode.type === 'list';
        // Find the root group (first element in path)
        const rootGroup = path[0];

        setSelectedGroupId(rootGroup.id);

        // If we need to drill down deeper
        if (path.length > 1) {
          const stack = isGroup ? path : path.slice(0, -1);
          // Ensure the first item is the root group which is handled by sidebar,
          // so the stack should start from the root group
          setNavigationStack(stack);
        } else {
          setNavigationStack([rootGroup]);
        }
      }
    }
  }, [tree, initialNodeId]);

  // Handle default group selection fallback
  useEffect(() => {
    if (tree.length > 0 && (!initialNodeId || initialNodeId === -1) && selectedGroupId === null) {
      const firstGroup = tree.find((item) => item.type === 'father');
      if (firstGroup) {
        setSelectedGroupId(firstGroup.id);
      }
    }
  }, [tree, initialNodeId, selectedGroupId]);

  // Handle start at files
  useEffect(() => {
    if (isOpen && initialNodeId === -1) {
      setTimeout(() => {
        const sidebar = document.getElementById('editor-sidebar');
        if (sidebar) {
          sidebar.scrollTo({ top: sidebar.scrollHeight, behavior: 'smooth' });
        }
      }, 200);
    }
  }, [isOpen, initialNodeId, tree]);

  // Reset navigation stack when selected root group changes
  useEffect(() => {
    if (selectedGroupId) {
      // If we are already in this group (e.g. via initialNodeId logic), don't reset
      const currentRoot = navigationStack.length > 0 ? navigationStack[0] : null;
      if (currentRoot && currentRoot.id === selectedGroupId) {
        return;
      }

      const group = tree.find((item) => item.id === selectedGroupId);
      if (group) {
        setNavigationStack([group]);
      }
    } else {
      if (navigationStack.length > 0) {
        setNavigationStack([]);
      }
    }
  }, [selectedGroupId, tree, navigationStack]);

  const loadTemplate = async () => {
    setLoading(true);
    try {
      const { id } = await getLatestTemplateApi();
      if (id) {
        const treeData = await itemsTreeApi(id, {});
        setTree(treeData.items || []);
      }
    } catch (error) {
      console.error('Failed to load template', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      // ── Validazione campi obbligatori ────────────────────────────────────────
      if (status === 'closed') {
        const errors = getValidationErrors(tree, values);
        if (errors.missingValues.length > 0) {
          setValidationErrors(errors);
          setLoading(false);
          return;
        }
        setValidationErrors({ missingValues: [], missingNodes: [] });
      }
      // ────────────────────────────────────────────────────────────────────────

      const aggregatedValues: Record<
        string,
        {
          valueDefId: number;
          eye: string;
          valBool?: boolean;
          valText?: string;
          valNum?: number;
        }
      > = {};

      Object.entries(values).forEach(([key, val]) => {
        // Format: `${valueDefId}_${eye}_${suffix}` (suffix optional)
        const parts = key.split('_');
        const valueDefId = Number(parts[0]);
        const eye = parts[1] || 'none';
        const suffix = parts[2]; // 'bool', 'text', or undefined

        const aggKey = `${valueDefId}_${eye}`;

        if (!aggregatedValues[aggKey]) {
          aggregatedValues[aggKey] = { valueDefId, eye: eye };
        }

        if (suffix === 'bool') {
          aggregatedValues[aggKey].valBool = val as boolean;
        } else if (suffix === 'text') {
          aggregatedValues[aggKey].valText = val as string;
        } else {
          // Standard single value
          if (typeof val === 'boolean') aggregatedValues[aggKey].valBool = val;
          else if (typeof val === 'number') aggregatedValues[aggKey].valNum = val;
          else aggregatedValues[aggKey].valText = val as string;
        }
      });

      const valuesArray = Object.values(aggregatedValues)
        .map((agg) => ({
          ...agg,
          // Prioritize text, then num, then bool as the "main" value.
          value: agg.valText ?? agg.valNum ?? agg.valBool ?? '',
        }))
        .filter((agg) => {
          // If a checkbox is present and explicitly unchecked (false), the item is considered removed
          // regardless of any leftover text or numeric values.
          if (agg.valBool === false) return false;

          // Otherwise, only send records with meaningful content.
          return (
            agg.valBool === true ||
            (typeof agg.valText === 'string' && agg.valText !== '') ||
            agg.valNum != null
          );
        });

      let savedVisitId = visitId;
      if (visitId) {
        await updateVisitApi(visitId, {
          values: valuesArray,
        });
      } else {
        const created = await createVisitApi({
          patientId,
          date: new Date().toISOString(),
          status: 'draft',
          values: valuesArray,
        });
        savedVisitId = created.id.toString();
      }

      // Dispatch background upload immediately if files exist
      if (pendingFiles.length > 0 && savedVisitId) {
        startUpload(savedVisitId, pendingFiles);
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save visit', error);
      if (error.response?.status === 400 && error.response?.data?.message) {
        notifyHelper.error(t('error', 'Errore'), error.response.data.message);
      } else {
        notifyHelper.error(
          t('error', 'Errore'),
          t('common:genericError', 'Si è verificato un errore imprevisto.'),
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const pushToStack = (item: ItemTreeNodeDto) => {
    setNavigationStack((prev) => [...prev, item]);
  };

  const navigateToLevel = (index: number) => {
    setNavigationStack((prev) => prev.slice(0, index + 1));
  };

  const handleValueChange = (valueDefId: number, eye: string, val: string | number | boolean) => {
    setValues((prev) => ({
      ...prev,
      [`${valueDefId}_${eye}`]: val,
    }));
  };

  // Aggiorna dinamicamente gli errori di validazione mentre l'utente compila i campi (se ci sono errori attivi)
  useEffect(() => {
    setValidationErrors((prev) => {
      if (prev.missingValues.length > 0) {
        return getValidationErrors(tree, values);
      }
      return prev;
    });
  }, [values, tree]);

  // Auto-scroll the sidebar to the selected group when opening via deep link
  useEffect(() => {
    if (!initialNodeId || !selectedGroupId || hasScrolled) return;

    const timerId = setTimeout(() => {
      const sidebarEl = document.getElementById(`sidebar-group-${selectedGroupId}`);
      const sidebarContainer = sidebarEl?.closest('.overflow-y-auto');
      if (sidebarEl && sidebarContainer) {
        const sidebarContainerRect = sidebarContainer.getBoundingClientRect();
        const sidebarElRect = sidebarEl.getBoundingClientRect();
        const sidebarOffset = sidebarElRect.top - sidebarContainerRect.top + sidebarContainer.scrollTop;
        const sidebarScrollTo = sidebarOffset - sidebarContainerRect.height / 2 + sidebarElRect.height / 2;
        sidebarContainer.scrollTo({ top: Math.max(0, sidebarScrollTo), behavior: 'smooth' });
      }
      setHasScrolled(true);
    }, 150);

    return () => clearTimeout(timerId);
  }, [initialNodeId, selectedGroupId, hasScrolled]);

  const renderItem = (item: ItemTreeNodeDto) => {
    // Only render inputs/text here, seeing as groups are handled in the sidebar/layout logic
    // But we might have nested groups inside a main group, so we still keep the recursion for now,
    // although the top-level iteration is changed.

    const itemType = item.type.toLowerCase();
    const hasError = validationErrors.missingNodes.includes(item.id);

    if (itemType === 'father' || itemType === 'list') {
      return (
        <div
          id={`node-${item.id}`}
          key={item.id}
          onClick={() => pushToStack(item)}
          className={classNames(
            'mb-3 flex cursor-pointer scroll-mt-24 items-center justify-between rounded-lg border p-4 transition',
            hasError
              ? 'border-red-500 bg-red-50 hover:bg-red-100 dark:border-red-800 dark:bg-red-900/10 dark:hover:bg-red-900/20'
              : 'border-gray-100 bg-white hover:bg-gray-50 dark:border-gray-800 dark:bg-white/5 dark:hover:bg-white/10',
          )}
        >
          <div className="flex items-center gap-2">
            <span
              className={classNames(
                'font-semibold',
                hasError ? 'text-red-700 dark:text-red-400' : 'text-gray-900 dark:text-white',
              )}
            >
              {item.label}
            </span>
            {hasError && (
              <div
                className="h-2 w-2 rounded-full bg-red-500"
                title={t('patients:visit.missingRequiredTitle', 'Campi obbligatori mancanti')}
              ></div>
            )}
          </div>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            className={hasError ? 'text-red-400' : 'text-gray-400'}
          >
            <path
              d="M9 18L15 12L9 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );
    }

    return (
      <div id={`node-${item.id}`} key={item.id} className="scroll-mt-24">
        <EditorItemRenderer
          node={item}
          values={values}
          onChange={handleValueChange}
          validationErrors={validationErrors}
        />
      </div>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className={classNames(
        'relative flex h-[85vh] max-w-[90vw] flex-col overflow-hidden p-0 transition-colors duration-200',
        isDragActive ? 'border-brand-500 bg-brand-50/10 border-2' : '',
      )} // Override max-w-4xl, fixed height for layout
    >
      <div {...getRootProps()} className="flex h-full w-full flex-col outline-none">
        <input {...getInputProps()} />

        {/* Drag Overlay */}
        {isDragActive && (
          <div className="bg-brand-500/20 absolute inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
            <div className="rounded-2xl bg-white px-8 py-6 text-center shadow-2xl dark:bg-gray-800">
              <svg
                className="text-brand-500 mx-auto mb-4 h-12 w-12"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('common:dropFilesHere')}</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                {t('patients:visit.dropFilesHint')}
              </p>
            </div>
          </div>
        )}
        {/* Header */}
        <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            {visitId ? t('patients:page.editVisit') : t('patients:page.addVisit')}
          </h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              {t('common:cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} disabled={loading}>
              {status === 'closed' ? t('common:save') : t('patients:page.saveDraft')}
            </Button>
          </div>
        </div>

        {/* Content Area - Split View */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Sidebar (Navigation) */}
          <div
            id="editor-sidebar"
            className="flex w-1/4 flex-col border-r bg-gray-50/50 dark:border-gray-800 dark:bg-black/20"
          >
            {/* Scrollable Navigation */}
            <div className="flex-1 overflow-y-auto p-4">
              <nav className="space-y-1">
                {tree.map((group) => {
                  const hasError = validationErrors.missingNodes.includes(group.id);
                  return (
                    <button
                      id={`sidebar-group-${group.id}`}
                      key={group.id}
                      onClick={() => setSelectedGroupId(group.id)}
                      className={classNames(
                        'flex w-full items-center justify-between rounded-lg px-4 py-3 text-left text-sm font-medium transition-colors',
                        selectedGroupId === group.id
                          ? hasError
                            ? 'border border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400'
                            : 'bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400 border-brand-200 dark:border-brand-800 border'
                          : hasError
                            ? 'border border-transparent text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/10'
                            : 'border border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white',
                      )}
                    >
                      <span>{group.label}</span>
                      {hasError && (
                        <div
                          className="h-2 w-2 rounded-full bg-red-500"
                          title={t('patients:visit.missingRequiredTitle', 'Campi obbligatori mancanti')}
                        ></div>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Fixed Bottom Summary (Legend & Files) */}
            <div className="border-t border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              {/* Legend */}
              <div className="mb-6">
                <h4 className="mb-3 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                  {t('patients:visit.legend', 'Legenda')}
                </h4>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <div className="flex h-5 w-5 items-center justify-center rounded-md bg-red-50 font-bold text-red-500 ring-1 ring-red-500/10 ring-inset dark:bg-red-900/20">
                      *
                    </div>
                    <span>{t('patients:visit.isRequiredBadge')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <div className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-50 text-sky-500 ring-1 ring-sky-500/10 ring-inset dark:bg-sky-900/20">
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 2a10 10 0 0 1 10 10M12 2a10 10 0 0 0-10 10M12 22a10 10 0 0 0 10-10M12 22a10 10 0 0 1-10-10" />
                        <circle cx="12" cy="12" r="3" fill="currentColor" />
                      </svg>
                    </div>
                    <span>{t('patients:visit.isPersistentBadge')}</span>
                  </div>
                </div>
              </div>

              {/* File Upload Zone */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                    {t('common:attachments')}
                  </h4>
                  <span className="bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold">
                    {pendingFiles.length + existingFiles.length}
                  </span>
                </div>

                <button
                  onClick={() => {
                    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
                    if (input) input.click();
                  }}
                  className="hover:border-brand-400 hover:bg-brand-50 hover:text-brand-600 dark:hover:border-brand-800 dark:hover:bg-brand-900/10 dark:hover:text-brand-400 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-2 text-xs font-medium text-gray-600 transition dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 4v16m-8-8h16"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {t('common:chooseFiles')}
                </button>

                {(existingFiles.length > 0 || pendingFiles.length > 0) && (
                  <div className="mt-3 max-h-40 space-y-2 overflow-y-auto pr-1">
                    {/* Existing Files */}
                    {existingFiles.map((file) => {
                      const isImage = file.type === 'image';
                      const isDeleting = deletingFileIds.has(Number(file.id));
                      return (
                        <div
                          key={`existing-${file.id}`}
                          className={classNames(
                            'flex items-center justify-between rounded-lg border border-gray-100 bg-white p-2 text-sm shadow-xs dark:border-gray-800 dark:bg-gray-900',
                            isDeleting ? 'opacity-50' : '',
                          )}
                        >
                          <div className="flex w-0 flex-1 items-center gap-2">
                            {isImage ? (
                              <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
                                <img
                                  src={getStorageUrl(file.path)}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="bg-brand-50 text-brand-600 dark:bg-brand-900/20 dark:text-brand-400 flex h-6 w-6 shrink-0 items-center justify-center rounded">
                                <svg
                                  className="h-3 w-3"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </div>
                            )}
                            <span
                              className="truncate text-[11px] text-gray-700 dark:text-gray-300"
                              title={file.filename}
                            >
                              {file.filename}
                            </span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeExistingFile(Number(file.id));
                            }}
                            className="ml-2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-red-500 dark:hover:bg-gray-800"
                            disabled={isDeleting}
                          >
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>
                      );
                    })}

                    {/* Pending Files */}
                    {pendingFiles.map((file, idx) => {
                      const isImage = file.type.startsWith('image/');
                      return (
                        <div
                          key={`pending-${idx}`}
                          className="flex items-center justify-between rounded-lg border border-gray-100 bg-white p-2 text-sm shadow-xs dark:border-gray-800 dark:bg-gray-900"
                        >
                          <div className="flex w-0 flex-1 items-center gap-2">
                            {isImage ? (
                              <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
                                <img
                                  src={URL.createObjectURL(file)}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="bg-brand-50 text-brand-600 dark:bg-brand-900/20 dark:text-brand-400 flex h-6 w-6 items-center justify-center rounded">
                                <svg
                                  className="h-3 w-3"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </div>
                            )}
                            <span
                              className="truncate text-[11px] text-gray-700 dark:text-gray-300"
                              title={file.name}
                            >
                              {file.name}
                            </span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile(idx);
                            }}
                            className="ml-2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-red-500 dark:hover:bg-gray-800"
                          >
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="relative flex flex-1 flex-col overflow-hidden bg-white dark:bg-gray-900">
            {loading && !tree.length ? (
              <div className="flex h-full items-center justify-center text-gray-400">
                {t('common:loading')}
              </div>
            ) : currentGroup ? (
              <div className="flex h-full flex-1 flex-col">
                {/* Breadcrumb / Navigation Header */}
                <div className="border-b bg-white px-8 py-4 dark:border-gray-800 dark:bg-gray-900">
                  <nav className="flex items-center text-sm font-medium text-gray-500 dark:text-gray-400">
                    {navigationStack.map((item, index) => (
                      <div key={item.id} className="flex items-center">
                        {index > 0 && (
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            className="mx-2 text-gray-400"
                          >
                            <path
                              d="M9 18L15 12L9 6"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                        <button
                          onClick={() => navigateToLevel(index)}
                          className={classNames(
                            'transition-colors hover:text-gray-900 dark:hover:text-white',
                            index === navigationStack.length - 1
                              ? 'font-bold text-gray-900 dark:text-white'
                              : '',
                          )}
                        >
                          {item.label}
                        </button>
                      </div>
                    ))}
                  </nav>
                  {navigationStack.length > 1 && (
                    <button
                      onClick={() => navigateToLevel(navigationStack.length - 2)}
                      className="text-brand-600 hover:text-brand-700 dark:text-brand-400 mt-2 flex items-center gap-1 text-xs font-semibold"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M15 18L9 12L15 6"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      {t('common:back')}
                    </button>
                  )}
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-8">
                  <div className="animate-fadeIn mx-auto max-w-3xl">
                    <div className="space-y-4">
                      {currentGroup.type === 'father' ? (
                        <>
                          {currentGroup.children?.map(renderItem)}
                          {!currentGroup.children?.length && (
                            <div className="py-10 text-center text-gray-400 italic">
                              {t('patients:page.noItems')}
                            </div>
                          )}
                        </>
                      ) : currentGroup.type === 'list' ? (
                        // LIST ITEM: Render the list group using EditorItemList
                        <div id={`node-${currentGroup.id}`} className="scroll-mt-24">
                          <EditorItemList
                            node={currentGroup}
                            values={values}
                            onChange={handleValueChange}
                            validationErrors={validationErrors}
                          />
                        </div>
                      ) : (
                        renderItem(currentGroup)
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-gray-400 italic">
                {t('patients:page.selectSection')}
              </div>
            )}
          </div>
        </div>

        {/* Footer removed inside modal content since actions are now in header for better UX on tablets */}
      </div>
    </Modal>
  );
}
