import { useQuery } from '@tanstack/react-query';
import { VisitDetailsResponseDto } from '@eyesup/contracts';
import { http } from '../api/http/axios';

const fetchVisitDetails = async (visitId: number): Promise<VisitDetailsResponseDto> => {
  const { data } = await http.get<VisitDetailsResponseDto>(`/visits/${visitId}`);
  return data;
};

export const useVisitDetails = (visitId: number) => {
  return useQuery({
    queryKey: ['visit', visitId],
    queryFn: () => fetchVisitDetails(visitId),
    enabled: !!visitId && !isNaN(visitId),
  });
};
