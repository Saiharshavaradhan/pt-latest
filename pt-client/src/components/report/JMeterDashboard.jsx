import React from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function JMeterDashboard({ data }) {
  if (!data || Object.keys(data).length === 0) {
    return (
      <div className="p-8 border rounded-lg text-center">
        <p className="text-lg font-medium">No JMeter results available</p>
        <p className="text-sm text-gray-500">Run a test to see performance metrics</p>
      </div>
    );
  }

  const { summary } = data;

  // Format data for the metrics cards
  const metrics = [
    { 
      title: "Total Requests", 
      value: summary.total_requests,
      description: "Total requests made"
    },
    { 
      title: "Success Count", 
      value: summary.success_count,
      description: "Successful requests"
    },
    { 
      title: "Failure Count", 
      value: summary.failure_count,
      description: "Failed requests"
    },
    { 
      title: "Error Rate", 
      value: `${summary['error_rate_%']}%`, 
      description: "Percentage of errors",
      highlight: summary['error_rate_%'] > 10
    },
    { 
      title: "Avg Response Time", 
      value: `${summary.avg_response_time_ms} ms`, 
      description: "Average response time"
    },
    { 
      title: "Median Response Time", 
      value: `${summary.median_response_time_ms} ms`, 
      description: "Median response time"
    },
    { 
      title: "Min Response Time", 
      value: `${summary.min_response_time_ms} ms`, 
      description: "Minimum response time"
    },
    { 
      title: "Max Response Time", 
      value: `${summary.max_response_time_ms} ms`, 
      description: "Maximum response time"
    },
    { 
      title: "Avg Latency", 
      value: `${summary.avg_latency_ms} ms`, 
      description: "Average latency"
    },
    { 
      title: "Avg Connect Time", 
      value: `${summary.avg_connect_time_ms} ms`, 
      description: "Average connection time"
    },
    { 
      title: "Throughput", 
      value: `${summary.throughput_rps.toFixed(2)} req/sec`, 
      description: "Requests per second"
    },
    { 
      title: "Avg Bytes Received", 
      value: `${summary.avg_bytes_received} bytes`, 
      description: "Average bytes received"
    },
    { 
      title: "Avg Bytes Sent", 
      value: `${summary.avg_bytes_sent} bytes`, 
      description: "Average bytes sent"
    }
  ];

  // Prepare response time distribution data from samples
  const responseDistribution = data.samples && data.samples.length > 0 ? 
    data.samples.map(sample => ({
      elapsed: parseInt(sample.elapsed),
      label: sample.label,
      success: sample.success === "true"
    })) : [];

  return (
    <div className="p-6">
      <h3 className="text-xl font-semibold mb-6">JMeter Performance Metrics</h3>
      
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {metrics.map((metric, index) => (
          <div 
            key={index} 
            className={`p-4 border rounded-lg ${metric.highlight ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'}`}
          >
            <div className="text-sm text-gray-600">{metric.title}</div>
            <div className={`text-xl font-bold mt-1 ${metric.highlight ? 'text-red-600' : 'text-gray-800'}`}>
              {metric.value}
            </div>
            <div className="text-xs text-gray-500 mt-1">{metric.description}</div>
          </div>
        ))}
      </div>

      {/* Samples Table */}
      {data.samples && data.samples.length > 0 && (
        <div className="mb-6">
          <h4 className="text-lg font-medium mb-4">Request Samples</h4>
          <div className="overflow-x-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Label</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Response Time</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Latency</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Bytes</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.samples.map((sample, index) => (
                  <tr key={index}>
                    <td className="px-4 py-2 text-sm">{sample.label}</td>
                    <td className="px-4 py-2 text-sm">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        sample.success === "true" ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {sample.responseCode} {sample.responseMessage}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-sm">{sample.elapsed} ms</td>
                    <td className="px-4 py-2 text-sm">{sample.Latency} ms</td>
                    <td className="px-4 py-2 text-sm">{sample.bytes} bytes</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Response Time Chart */}
      {responseDistribution.length > 0 && (
        <div className="p-5 border rounded-lg mb-6">
          <h4 className="text-lg font-medium mb-4">Response Times</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={responseDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  formatter={(value) => [`${value} ms`, 'Response Time']}
                  contentStyle={{ borderRadius: '6px', border: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="elapsed" fill="#4f46e5" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}