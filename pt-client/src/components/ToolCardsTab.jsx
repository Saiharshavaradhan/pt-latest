import React, { useState } from "react";
import ToolCard from "./utils/ToolCard";
import JMeterLogo from "./logos/JMeterLogo";
import LocustLogo from "./logos/LocustLogo";
import K6Logo from "./logos/K6Logo";
import LighthouseLogo from "./logos/LighthouseLogo";
import TestTypeConfiguration from "./TestTypeConfiguration";

export default function ToolCardsTab({ selectedTools, toggleTool }) {
  const [testTypeConfig, setTestTypeConfig] = useState({});

  const handleTestTypeChange = (config) => {
    setTestTypeConfig(config);
  };

  const tools = [
    {
      title: "JMeter",
      description: "Load testing with detailed performance analysis",
      tags: ["API Testing", "Web Application Load", "Database Performance"],
      icon: JMeterLogo,
    },
    {
      title: "Lighthouse",
      description: "Automated auditing for web performance and best practices",
      tags: ["Performance", "Accessibility", "SEO", "Best Practices"],
      icon: LighthouseLogo,
    },
    {
      title: "Locust",
      description: "Scalable user load testing tool written in Python",
      tags: ["Load Testing", "Distributed", "Python Based"],
      icon: LocustLogo,
    },
    {
      title: "K6",
      description: "Modern load testing tool for developers and CI/CD",
      tags: ["Load Testing", "JavaScript Scripting", "CI/CD Integration"],
      icon: K6Logo,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Tool Selection Section */}
      <div>
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Select Testing Tools</h2>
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
      </div>

      {/* Test Type Configuration Section */}
      <TestTypeConfiguration 
        selectedTools={selectedTools}
        onTestTypeChange={handleTestTypeChange}
      />
    </div>
  );
}
