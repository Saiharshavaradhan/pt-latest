import React from "react";
import ToolCard from "./utils/ToolCard";
import { FiCpu, FiActivity, FiTrendingUp, FiBarChart2 } from "react-icons/fi";

export default function ToolCardsTab({ selectedTools, toggleTool }) {
  const tools = [
    {
      title: "JMeter",
      description: "Load testing with detailed performance analysis",
      tags: ["API Testing", "Web Application Load", "Database Performance"],
      icon: FiCpu,
    },
    {
      title: "Lighthouse",
      description: "Automated auditing for web performance and best practices",
      tags: ["Performance", "Accessibility", "SEO", "Best Practices"],
      icon: FiActivity,
    },
    {
      title: "Locust",
      description: "Scalable user load testing tool written in Python",
      tags: ["Load Testing", "Distributed", "Python Based"],
      icon: FiTrendingUp,
    },
    {
      title: "K6",
      description: "Modern load testing tool for developers and CI/CD",
      tags: ["Load Testing", "JavaScript Scripting", "CI/CD Integration"],
      icon: FiBarChart2,
    },
  ];

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {tools.map((tool, idx) => (
        <ToolCard
          key={idx}
          {...tool}
          checked={selectedTools.includes(tool.title)}
          onToggle={() => toggleTool(tool.title)}
        />
      ))}
    </div>
  );
}
