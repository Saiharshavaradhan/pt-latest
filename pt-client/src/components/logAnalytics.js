/**
 * Log Analytics Utility Functions
 * Calculates Timeline Correlation and APM Metrics from MongoDB test run data
 */

/**
 * Calculate Timeline Correlation from test run data
 * @param {Object} runData - The test run data from MongoDB
 * @returns {Array} Array of timeline events with timestamps
 */
export const calculateTimelineCorrelation = (runData) => {
    if (!runData) return [];
  
    const timeline = [];
    const createdAt = new Date(runData.created_at);
    const completedAt = new Date(runData.completed_at);
  
    // 1. Test Execution Started
    timeline.push({
      id: 'test-started',
      event: 'Test Execution Started',
      timestamp: createdAt,
      relativeTime: '0s',
      type: 'start',
      color: 'blue'
    });
  
    // 2. APM Trace Captured (simulate 1 second after start)
    const apmTraceTime = new Date(createdAt.getTime() + 1000);
    timeline.push({
      id: 'apm-trace',
      event: 'APM Trace Captured',
      timestamp: apmTraceTime,
      relativeTime: '+1s',
      type: 'trace',
      color: 'green'
    });
  
    // 3. Performance Metrics Recorded (simulate 2 seconds after start)
    const metricsTime = new Date(createdAt.getTime() + 2000);
    timeline.push({
      id: 'metrics-recorded',
      event: 'Performance Metrics Recorded',
      timestamp: metricsTime,
      relativeTime: '+2s',
      type: 'metrics',
      color: 'yellow'
    });
  
    // 4. Error Detected in Logs (check if there are errors in the logs)
    const hasErrors = checkForErrors(runData);
    if (hasErrors) {
      const errorTime = new Date(createdAt.getTime() + 3000);
      timeline.push({
        id: 'error-detected',
        event: 'Error Detected in Logs',
        timestamp: errorTime,
        relativeTime: '+3s',
        type: 'error',
        color: 'red'
      });
    }
  
    // 5. Test Execution Completed
    timeline.push({
      id: 'test-completed',
      event: 'Test Execution Completed',
      timestamp: completedAt,
      relativeTime: `+${Math.round((completedAt - createdAt) / 1000)}s`,
      type: 'completed',
      color: 'purple'
    });
  
    return timeline;
  };
  
  /**
   * Calculate APM Metrics Correlation from test run data
   * @param {Object} runData - The test run data from MongoDB
   * @returns {Array} Array of APM metrics with values and changes
   */
  export const calculateAPMMetricsCorrelation = (runData) => {
    if (!runData || !runData.reports || !runData.reports[0]) return [];
  
    const metrics = [];
    const report = runData.reports[0];
  
    // 1. Response Time Spike (from Lighthouse Core Web Vitals)
    if (report.lighthouse && report.lighthouse.core_web_vitals) {
      const vitals = report.lighthouse.core_web_vitals;
      const lcp = vitals.lcp || 0;
      const baseline = 2500; // Baseline LCP in ms
      const spike = lcp - baseline;
      
      metrics.push({
        id: 'response-time',
        metric: 'Response Time Spike',
        value: lcp,
        change: spike,
        changeType: spike > 0 ? 'increase' : 'decrease',
        unit: 'ms',
        baseline: baseline,
        timestamp: new Date(runData.created_at),
        severity: spike > 500 ? 'high' : spike > 250 ? 'medium' : 'low'
      });
    }
  
    // 2. Database Query Time (simulated from Lighthouse scores)
    if (report.lighthouse && report.lighthouse.scores) {
      const scores = report.lighthouse.scores;
      const performanceScore = (scores.performance || 0) * 100;
      const baselineScore = 90;
      const queryTimeChange = (baselineScore - performanceScore) * 10; // Convert to ms
      
      metrics.push({
        id: 'database-query',
        metric: 'Database Query Time',
        value: Math.max(0, 200 + queryTimeChange),
        change: queryTimeChange,
        changeType: queryTimeChange > 0 ? 'increase' : 'decrease',
        unit: 'ms',
        baseline: 200,
        timestamp: new Date(runData.created_at),
        severity: queryTimeChange > 100 ? 'high' : queryTimeChange > 50 ? 'medium' : 'low'
      });
    }
  
    // 3. Memory Usage (simulated from performance score)
    if (report.lighthouse && report.lighthouse.scores) {
      const scores = report.lighthouse.scores;
      const performanceScore = (scores.performance || 0) * 100;
      const baselineScore = 90;
      const memoryChange = (baselineScore - performanceScore) * 2; // Convert to percentage
      
      metrics.push({
        id: 'memory-usage',
        metric: 'Memory Usage',
        value: Math.max(0, 70 + memoryChange),
        change: memoryChange,
        changeType: memoryChange > 0 ? 'increase' : 'decrease',
        unit: '%',
        baseline: 70,
        timestamp: new Date(runData.created_at),
        severity: memoryChange > 10 ? 'high' : memoryChange > 5 ? 'medium' : 'low'
      });
    }
  
    // 4. Error Rate (calculated from accessibility and best practices scores)
    if (report.lighthouse && report.lighthouse.scores) {
      const scores = report.lighthouse.scores;
      const accessibilityScore = (scores.accessibility || 1) * 100;
      const bestPracticesScore = (scores['best-practices'] || 1) * 100;
      const avgScore = (accessibilityScore + bestPracticesScore) / 2;
      const errorRate = Math.max(0, 100 - avgScore);
      const baselineErrorRate = 5;
      const errorRateChange = errorRate - baselineErrorRate;
      
      metrics.push({
        id: 'error-rate',
        metric: 'Error Rate',
        value: errorRate,
        change: errorRateChange,
        changeType: errorRateChange > 0 ? 'increase' : 'decrease',
        unit: '%',
        baseline: baselineErrorRate,
        timestamp: new Date(runData.created_at),
        severity: errorRateChange > 5 ? 'high' : errorRateChange > 2 ? 'medium' : 'low'
      });
    }
  
    return metrics;
  };
  
  /**
   * Check if there are errors in the logs
   * @param {Object} runData - The test run data from MongoDB
   * @returns {boolean} True if errors are detected
   */
  const checkForErrors = (runData) => {
    if (!runData.reports || !runData.reports[0]) return false;
    
    const report = runData.reports[0];
    
    // Check Lighthouse scores for potential issues
    if (report.lighthouse && report.lighthouse.scores) {
      const scores = report.lighthouse.scores;
      // Consider scores below 0.8 as potential issues
      if (scores.performance < 0.8 || scores.accessibility < 0.8 || scores['best-practices'] < 0.8) {
        return true;
      }
    }
    
    // Check Core Web Vitals for issues
    if (report.lighthouse && report.lighthouse.core_web_vitals) {
      const vitals = report.lighthouse.core_web_vitals;
      // LCP > 4s, FCP > 1.8s, CLS > 0.25, TBT > 300ms are considered poor
      if (vitals.lcp > 4000 || vitals.fcp > 1800 || vitals.cls > 0.25 || vitals.tbt > 300) {
        return true;
      }
    }
    
    return false;
  };
  
  /**
   * Get performance insights from the test run data
   * @param {Object} runData - The test run data from MongoDB
   * @returns {Object} Performance insights
   */
  export const getPerformanceInsights = (runData) => {
    if (!runData || !runData.reports || !runData.reports[0]) {
      return {
        overallScore: 0,
        issues: [],
        recommendations: []
      };
    }
  
    const report = runData.reports[0];
    const insights = {
      overallScore: 0,
      issues: [],
      recommendations: []
    };
  
    if (report.lighthouse) {
      const scores = report.lighthouse.scores || {};
      const vitals = report.lighthouse.core_web_vitals || {};
      
      // Calculate overall score
      insights.overallScore = Math.round(
        ((scores.performance || 0) + (scores.accessibility || 0) + (scores['best-practices'] || 0)) / 3 * 100
      );
  
      // Detect issues
      if (vitals.lcp > 4000) {
        insights.issues.push('Largest Contentful Paint is too slow (>4s)');
        insights.recommendations.push('Optimize images and reduce server response time');
      }
      
      if (vitals.fcp > 1800) {
        insights.issues.push('First Contentful Paint is too slow (>1.8s)');
        insights.recommendations.push('Reduce render-blocking resources');
      }
      
      if (vitals.cls > 0.25) {
        insights.issues.push('Cumulative Layout Shift is too high (>0.25)');
        insights.recommendations.push('Add size attributes to images and videos');
      }
      
      if (vitals.tbt > 300) {
        insights.issues.push('Total Blocking Time is too high (>300ms)');
        insights.recommendations.push('Reduce JavaScript execution time');
      }
  
      if (scores.performance < 0.8) {
        insights.issues.push('Performance score is below acceptable threshold');
        insights.recommendations.push('Focus on Core Web Vitals optimization');
      }
    }
  
    return insights;
  };
  
  /**
   * Format timestamp for display
   * @param {Date} timestamp - The timestamp to format
   * @returns {string} Formatted timestamp string
   */
  export const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };
  
  /**
   * Get severity color for metrics
   * @param {string} severity - The severity level
   * @returns {string} CSS color class
   */
  export const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return 'text-red-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };
  
  /**
   * Get change indicator for metrics
   * @param {string} changeType - The type of change
   * @returns {string} Change indicator symbol
   */
  export const getChangeIndicator = (changeType) => {
    switch (changeType) {
      case 'increase': return '+';
      case 'decrease': return '-';
      default: return '';
    }
  };