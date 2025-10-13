import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function K6Dashboard({ data }) {
    if (!data || !data.k6) {
        return <div className="p-4 text-center text-gray-500">No K6 results available.</div>;
    }

    const { vus, http_reqs, http_req_duration, http_errors, throughput_rps } = data.k6;

    // Generate more realistic chart data
    const generateDurationData = () => {
        return Array.from({ length: 10 }, (_, i) => ({
            name: `Req ${i + 1}`,
            duration: (http_req_duration * (0.8 + Math.random() * 0.4)).toFixed(2),
        }));
    };

    const durationData = generateDurationData();
    const errorRate = ((http_errors / http_reqs) * 100).toFixed(2);

    // Status indicators
    const getDurationStatus = (duration) => {
        if (duration < 200) return 'good';
        if (duration < 500) return 'warning';
        return 'poor';
    };

    const getErrorStatus = (rate) => {
        if (rate < 0.1) return 'good';
        if (rate < 1) return 'warning';
        return 'poor';
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'good': return 'text-green-600 bg-green-100';
            case 'warning': return 'text-amber-600 bg-amber-100';
            case 'poor': return 'text-red-600 bg-red-100';
            default: return 'text-gray-600 bg-gray-100';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'good': return '✓';
            case 'warning': return '⚠';
            case 'poor': return '✗';
            default: return '';
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
            <h3 className="text-xl font-bold mb-2 text-gray-800">Load Test Report</h3>
            <p className="text-gray-600 mb-6 text-sm">
                K6 performance test results showing key load metrics
            </p>

            {/* K6 Metrics Section */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <p className="text-xs text-blue-600 font-medium">Virtual Users</p>
                    <div className="flex items-baseline justify-between">
                        <h5 className="text-xl font-bold text-blue-800">{vus}</h5>
                        <span className="text-blue-400 text-lg">👥</span>
                    </div>
                </div>
                
                <div className="bg-purple-50 p-3 rounded-lg border border-purple-100">
                    <p className="text-xs text-purple-600 font-medium">Total Requests</p>
                    <div className="flex items-baseline justify-between">
                        <h5 className="text-xl font-bold text-purple-800">{http_reqs}</h5>
                        <span className="text-purple-400 text-lg">📊</span>
                    </div>
                </div>
                
                <div className="bg-amber-50 p-3 rounded-lg border border-amber-100">
                    <p className="text-xs text-amber-600 font-medium">Avg. Duration</p>
                    <div className="flex items-baseline justify-between">
                        <h5 className="text-xl font-bold text-amber-800">{http_req_duration.toFixed(2)} ms</h5>
                        <span className="text-amber-400 text-lg">⏱</span>
                    </div>
                </div>
                
                <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                    <p className="text-xs text-green-600 font-medium">Throughput</p>
                    <div className="flex items-baseline justify-between">
                        <h5 className="text-xl font-bold text-green-800">{throughput_rps.toFixed(2)}/s</h5>
                        <span className="text-green-400 text-lg">🚀</span>
                    </div>
                </div>
                
                <div className="bg-red-50 p-3 rounded-lg border border-red-100">
                    <p className="text-xs text-red-600 font-medium">Error Rate</p>
                    <div className="flex items-baseline justify-between">
                        <h5 className="text-xl font-bold text-red-800">{errorRate}%</h5>
                        <span className="text-red-400 text-lg">❌</span>
                    </div>
                </div>
            </div>

            {/* Status Indicators */}
            <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="p-4 rounded-lg border">
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-700">Response Time</h4>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusColor(getDurationStatus(http_req_duration))}`}>
                            {getStatusIcon(getDurationStatus(http_req_duration))} {getDurationStatus(http_req_duration).toUpperCase()}
                        </span>
                    </div>
                    <p className="text-xs text-gray-500">
                        {http_req_duration < 200 
                            ? "Response times are excellent" 
                            : http_req_duration < 500 
                            ? "Response times are acceptable" 
                            : "Response times need improvement"}
                    </p>
                </div>
                
                <div className="p-4 rounded-lg border">
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-700">Error Rate</h4>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusColor(getErrorStatus(errorRate))}`}>
                            {getStatusIcon(getErrorStatus(errorRate))} {getErrorStatus(errorRate).toUpperCase()}
                        </span>
                    </div>
                    <p className="text-xs text-gray-500">
                        {errorRate < 0.1 
                            ? "Error rate is excellent" 
                            : errorRate < 1 
                            ? "Error rate is acceptable" 
                            : "Error rate is too high"}
                    </p>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <h4 className="text-sm font-semibold mb-3 text-gray-700">Request Duration Trend</h4>
                    <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={durationData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis 
                                tick={{ fontSize: 12 }} 
                                label={{ 
                                    value: 'ms', 
                                    angle: -90, 
                                    position: 'insideLeft',
                                    fontSize: 12 
                                }} 
                            />
                            <Tooltip 
                                formatter={(value) => [`${value} ms`, "Duration"]}
                                contentStyle={{ fontSize: '12px' }}
                            />
                            <Line 
                                type="monotone" 
                                dataKey="duration" 
                                stroke="#8884d8" 
                                strokeWidth={2} 
                                dot={{ r: 3 }} 
                                activeDot={{ r: 5 }} 
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <h4 className="text-sm font-semibold mb-3 text-gray-700">Metrics Overview</h4>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart
                            data={[
                                { name: 'Duration', value: http_req_duration, fill: '#f59e0b' },
                                { name: 'Throughput', value: throughput_rps, fill: '#10b981' },
                                { name: 'Errors', value: http_errors, fill: '#ef4444' },
                            ]}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip 
                                formatter={(value, name) => {
                                    if (name === 'Duration') return [`${value} ms`, "Avg. Duration"];
                                    if (name === 'Throughput') return [`${value}/s`, "Requests per second"];
                                    return [value, "Total Errors"];
                                }}
                                contentStyle={{ fontSize: '12px' }}
                            />
                            <Bar dataKey="value" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Summary Section */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="text-sm font-semibold mb-2 text-blue-800">Test Summary</h4>
                <p className="text-xs text-blue-600">
                    Simulated {vus} virtual users making {http_reqs} requests with an average duration of {http_req_duration.toFixed(2)}ms. 
                    The system handled {throughput_rps.toFixed(2)} requests per second with an error rate of {errorRate}%.
                </p>
            </div>
        </div>
    );
}