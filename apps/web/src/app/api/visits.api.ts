import {
  Pagination,
  VisitResponseDto,
  VisitListQueryDto,
  VisitFileResponseDto,
  VisitDetailsResponseDto,
  ItemTreeResponseDto,
} from '@eyesup/contracts';
import { http } from '@fe/app/api/http/axios';

export async function fetchVisitsApi(query: VisitListQueryDto): Promise<Pagination<VisitResponseDto>> {
  const { patientId, page, limit } = query;
  const res = await http.get<Pagination<VisitResponseDto>>('/visits', {
    params: {
      patientId,
      page,
      limit,
    },
  });
  return res.data;
}

export async function getVisitByIdApi(id: string): Promise<VisitDetailsResponseDto> {
  const res = await http.get<VisitDetailsResponseDto>(`/visits/${id}`);
  return res.data;
}

export async function createVisitApi(data: {
  patientId: number;
  date: string;
  status?: string;
  values?: { valueDefId: number; value: string | number | boolean; eye?: string }[];
}): Promise<VisitResponseDto> {
  const res = await http.post<VisitResponseDto>('/visits', data);
  return res.data;
}

export async function updateVisitApi(
  id: string,
  data: {
    date?: string;
    status?: string;
    values?: { valueDefId: number; value: string | number | boolean; eye?: string }[];
  },
): Promise<VisitResponseDto> {
  const res = await http.patch<VisitResponseDto>(`/visits/${id}`, data);
  return res.data;
}

export async function getLatestTemplateApi(): Promise<{ id: number }> {
  const res = await http.get<{ id: number }>('/visits/templates/latest');
  return res.data;
}

export async function getVisitFilesApi(id: string | number): Promise<VisitFileResponseDto[]> {
  const res = await http.get<VisitFileResponseDto[]>(`/visits/${id}/files`);
  return res.data;
}

export async function uploadVisitFilesApi(
  id: string | number,
  files: File[],
): Promise<VisitFileResponseDto[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));

  const res = await http.post<VisitFileResponseDto[]>(`/visits/${id}/files`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}

export async function deleteVisitFileApi(
  id: string | number,
  fileId: string | number,
): Promise<{ success: boolean }> {
  const res = await http.delete<{ success: boolean }>(`/visits/${id}/files/${fileId}`);
  return res.data;
}

export async function deleteVisitApi(id: string | number): Promise<VisitResponseDto> {
  const res = await http.delete<VisitResponseDto>(`/visits/${id}`);
  return res.data;
}

/**
 * Carica i valori persistenti dell'ultima visita di un paziente.
 * Restituisce un Record<string, value> nel formato atteso dal VisitEditor.
 * Restituisce {} se non esiste nessuna visita precedente.
 *
 * Strategia: usa il template (già incluso nella VisitDetailsResponseDto) per
 * determinare quali valueDef sono persistenti, poi filtra i clinical values.
 */
export async function getLastVisitPersistentValuesApi(
  patientId: number,
  targetTemplateVersionId: number,
): Promise<Record<string, string | number | boolean>> {
  try {
    // 1. Prendi l'ultima visita del paziente (page 1, limit 1, ordinata per data desc dal backend)
    const listRes = await http.get<Pagination<VisitResponseDto>>('/visits', {
      params: { patientId, page: 1, limit: 1 },
    });

    const lastVisit = listRes.data?.data?.[0];
    if (!lastVisit) return {};

    // 2. Carica i dettagli completi della vecchia visita per estrarre i valori
    const detailRes = await http.get<VisitDetailsResponseDto>(`/visits/${lastVisit.id}`);
    const detail = detailRes.data;
    if (!detail) return {};

    // 3. Carica il nuovo template tree (targetTemplateVersionId) per trovare i nuovi ID corrispondenti ai codici persistenti
    const newTemplateRes = await http.get<ItemTreeResponseDto>('/items/tree', {
      params: { templateVersionId: targetTemplateVersionId, status: 'ACTIVE' },
    });
    const newTemplate = newTemplateRes.data;
    if (!newTemplate) return {};

    // 4. Mappa: codice_invariante o id_diretto -> { id: nuovo_valueDefId, type: nuovo_type }
    const newPersistentDefsByCode = new Map<string, { id: number; type: string }>();
    const newPersistentDefsById = new Map<number, { id: number; type: string }>();

    function extractNewPersistentCodes(nodes: typeof newTemplate.items) {
      for (const node of nodes ?? []) {
        for (const valueDef of node.values ?? []) {
          if (valueDef.isPersistent) {
            newPersistentDefsById.set(valueDef.id, { id: valueDef.id, type: valueDef.type });
            if (valueDef.code) {
              newPersistentDefsByCode.set(valueDef.code, { id: valueDef.id, type: valueDef.type });
            }
          }
        }
        extractNewPersistentCodes(node.children ?? []);
      }
    }
    extractNewPersistentCodes(newTemplate.items ?? []);

    if (newPersistentDefsById.size === 0) return {};

    // 5. Mappa i clinical values della vecchia visita nel formato atteso dal VisitEditor tramite il codice invariante (o l'ID come fallback legacy)
    const initVals: Record<string, string | number | boolean> = {};
    for (const v of detail.values ?? []) {
      let targetDef = null;

      // Seleziona il field target prima provando via code (tra nuove versioni di template), poi come fallback via id diretto (legacy sullo stesso template p.es.)
      if (v.code && newPersistentDefsByCode.has(v.code)) {
        targetDef = newPersistentDefsByCode.get(v.code);
      } else if (v.valueDefId && newPersistentDefsById.has(v.valueDefId)) {
        targetDef = newPersistentDefsById.get(v.valueDefId);
      }

      if (!targetDef) continue;

      const baseKey = `${targetDef.id}_${v.eye || 'none'}`;
      const type = targetDef.type?.toLowerCase() || '';

      if (type.startsWith('checkbutton')) {
        if (v.valBool !== undefined && v.valBool !== null) {
          initVals[`${baseKey}_bool`] = v.valBool;
        }
        if (
          v.valText !== undefined &&
          v.valText !== null &&
          (type.includes('text') || type.includes('year'))
        ) {
          initVals[`${baseKey}_text`] = v.valText;
        }
      } else if (type === 'note') {
        if (v.valText !== undefined && v.valText !== null) {
          initVals[`${baseKey}_text`] = v.valText;
        }
      } else {
        // generic input/text/picker
        if (v.valText !== undefined && v.valText !== null) {
          initVals[baseKey] = v.valText;
        } else if (v.valNum !== undefined && v.valNum !== null) {
          initVals[baseKey] = v.valNum;
        } else if (v.valBool !== undefined && v.valBool !== null) {
          // fallback
          initVals[baseKey] = v.valBool;
        }
      }
    }

    return initVals;
  } catch (e) {
    console.error('[getLastVisitPersistentValuesApi] Error:', e);
    return {};
  }
}
