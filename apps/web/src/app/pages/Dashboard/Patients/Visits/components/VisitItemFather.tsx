import { ItemTreeNodeDto, ClinicalValueResponseDto } from '@eyesup/contracts';
import { VisitItemRenderer } from './VisitItemRenderer';

interface VisitItemFatherProps {
  node: ItemTreeNodeDto;
  values: ClinicalValueResponseDto[];
  onEdit?: (node: ItemTreeNodeDto) => void;
}

// Helper to check if a node or any of its descendants has values
const hasValues = (node: ItemTreeNodeDto, values: ClinicalValueResponseDto[]): boolean => {
  // Check if current node has any values (based on its definitions)
  const nodeHasValues = values.some((v) => node.values.some((def) => def.id === v.valueDefId));
  if (nodeHasValues) return true;

  // Check recursively if any child has values
  if (node.children && node.children.length > 0) {
    return node.children.some((child) => hasValues(child, values));
  }

  return false;
};

export const VisitItemFather = ({ node, values, onEdit }: VisitItemFatherProps) => {
  // Filter children that have values (or their descendants have values)
  const visibleChildren = node.children.filter((child) => hasValues(child, values));

  if (visibleChildren.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900/50">
      <div className="mb-6 border-b border-gray-100 pb-4 dark:border-gray-800">
        <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">{node.label}</h2>
      </div>
      <div className="space-y-8">
        {visibleChildren.map((child) => (
          <VisitItemRenderer key={child.id} node={child} values={values} onEdit={onEdit} />
        ))}
      </div>
    </div>
  );
};
