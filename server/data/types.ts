export interface UsageRecord { date: string; service: string; originalService: string; region: string; requests: number; errors: number; p95_ms: number | null; cost_usd: number | null; }
export interface DataQuality { skippedRows: number; removedDuplicates: number; missingLatencyValues: number; invalidCostValues: number; normalizedServiceLabels: number; flaggedOutliers: number; conflicts: number; outlierRecords: Array<{date:string;service:string;region:string}>; }
export interface LoadedUsage { records: UsageRecord[]; quality: DataQuality; }
