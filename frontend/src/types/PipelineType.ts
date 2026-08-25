export const PipelineType = ["WATER","ELECTRIC","GAS","COMMUNICATION","VENTILATION"] as const;
export type PipelineType = (typeof PipelineType)[number];
export const PipelineTypeText: Record<PipelineType, string> = Object.fromEntries(PipelineType.map((value) => [value, value.replace(/_/g, " ")])) as Record<PipelineType, string>;
