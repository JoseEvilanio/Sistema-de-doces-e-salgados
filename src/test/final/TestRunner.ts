// Final test runner and performance benchmarking
import { BugDetector, BugMonitor, BugSeverity } from '@/utils/bugDetection';

export interface TestResult {
  testName: string;
  passed: boolean;
  duration: number;
  errors: string[];
  warnings: string[];
  performance: {
    renderTime: number;
    memoryUsage: number;
    interactionTime: number;
  };
}

export interface TestSuite {
  name: string;
  results: TestResult[];
  summary: {
    total: number;
    passed: number;
    failed: number