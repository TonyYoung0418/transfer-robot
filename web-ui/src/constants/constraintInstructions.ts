import type { ConstraintInstructionType } from '@/types/workflow'

export const CONSTRAINT_INSTRUCTION_TYPES: {
  value: ConstraintInstructionType
  label: string
  hint: string
  isDouble: boolean
}[] = [
  {
    value: 'load-single',
    label: '上料（单卷）',
    hint: '选取一个辅料架工位取空卷，选取一个分切机工位放空卷，然后添加指令。',
    isDouble: false,
  },
  {
    value: 'load-double',
    label: '上料（双卷）',
    hint: '选取两个辅料架工位取空卷，选取两个分切机工位放空卷，然后添加指令。',
    isDouble: true,
  },
  {
    value: 'unload-single',
    label: '卸料（单卷）',
    hint: '选取一个分切机工位取满卷，选取一个成品架工位放满卷，然后添加指令。',
    isDouble: false,
  },
  {
    value: 'unload-double',
    label: '卸料（双卷）',
    hint: '选取两个分切机工位取满卷，选取两个成品架工位放满卷，然后添加指令。',
    isDouble: true,
  },
]

export function instructionTypeLabel(type: ConstraintInstructionType): string {
  return CONSTRAINT_INSTRUCTION_TYPES.find((item) => item.value === type)?.label ?? type
}
