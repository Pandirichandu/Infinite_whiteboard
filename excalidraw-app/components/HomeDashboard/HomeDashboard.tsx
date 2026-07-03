import React, { useState, useEffect } from "react";

import { ExcalLogo } from "@excalidraw/excalidraw/components/icons";

import { loadProjects, deleteProject } from "../../data/projects";
import { TEMPLATES } from "../../templates";

import "./HomeDashboard.scss";

import type { Project } from "../../data/projects";
import type { Template } from "../../templates";

interface HomeDashboardProps {
  onClose: () => void;
  onNewCanvas: () => void;
  onLoadProject: (project: Project) => void;
  onLoadTemplate: (template: Template) => void;
  hasActiveProject: boolean;
}

export const HomeDashboard = ({
  onClose,
  onNewCanvas,
  onLoadProject,
  onLoadTemplate,
  hasActiveProject,
}: HomeDashboardProps) => {
  const [activeTab, setActiveTab] = useState<"recent" | "templates">("recent");
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  useEffect(() => {
    const fetchProjects = async () => {
      const projs = await loadProjects();
      setRecentProjects(projs);
    };
    fetchProjects();
  }, [activeTab]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this whiteboard?")) {
      await deleteProject(id);
      const projs = await loadProjects();
      setRecentProjects(projs);
    }
  };

  // Categories list
  const categories = [
    "All",
    "Product",
    "Engineering",
    "Design",
    "Business",
    "Education",
  ];

  // Filter templates
  const filteredTemplates = TEMPLATES.filter((tpl) => {
    const matchesSearch =
      tpl.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || tpl.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Filter projects
  const filteredProjects = recentProjects.filter((proj) =>
    proj.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="home-dashboard-overlay">
      <div className="home-dashboard">
        <header className="dashboard-header">
          <div className="header-brand">
            <div className="logo-container">{ExcalLogo}</div>
            <span className="brand-name">Infinite Whiteboard</span>
          </div>

          <div className="header-search">
            <input
              type="text"
              placeholder={
                activeTab === "recent"
                  ? "Search recent projects..."
                  : "Search templates..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="header-actions">
            {hasActiveProject && (
              <button className="back-button" onClick={onClose}>
                Go to Canvas
              </button>
            )}
          </div>
        </header>

        <div className="dashboard-content">
          <div className="content-sidebar">
            <div className="quick-actions-card">
              <h3>Quick Start</h3>
              <button className="action-btn primary" onClick={onNewCanvas}>
                <span className="btn-icon">+</span> New Blank Canvas
              </button>
            </div>

            <nav className="nav-tabs">
              <button
                className={`tab-link ${activeTab === "recent" ? "active" : ""}`}
                onClick={() => {
                  setActiveTab("recent");
                  setSearchQuery("");
                }}
              >
                Recent Projects
              </button>
              <button
                className={`tab-link ${
                  activeTab === "templates" ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab("templates");
                  setSearchQuery("");
                }}
              >
                Templates
              </button>
            </nav>

            {activeTab === "templates" && (
              <div className="category-filter">
                <h4>Categories</h4>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    className={`category-btn ${
                      selectedCategory === cat ? "active" : ""
                    }`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <main className="content-main">
            {activeTab === "recent" && (
              <div className="section-container">
                <h2 className="section-title">Recent Whiteboards</h2>
                {filteredProjects.length === 0 ? (
                  <div className="empty-state">
                    <p>No recent projects found.</p>
                    <button className="create-first-btn" onClick={onNewCanvas}>
                      Create Your First Whiteboard
                    </button>
                  </div>
                ) : (
                  <div className="project-grid">
                    {filteredProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="project-card"
                        onClick={() => onLoadProject(proj)}
                      >
                        <div className="project-card__thumbnail">
                          {proj.thumbnail ? (
                            <img src={proj.thumbnail} alt={proj.name} />
                          ) : (
                            <div className="thumbnail-fallback">
                              Empty Canvas
                            </div>
                          )}
                        </div>
                        <div className="project-card__info">
                          <div className="project-card__title-row">
                            <span className="project-card__title">
                              {proj.name}
                            </span>
                            <button
                              className="delete-card-btn"
                              onClick={(e) => handleDelete(e, proj.id)}
                              title="Delete project"
                            >
                              🗑️
                            </button>
                          </div>
                          <span className="project-card__meta">
                            Edited:{" "}
                            {new Date(proj.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "templates" && (
              <div className="section-container">
                <h2 className="section-title">Template Gallery</h2>
                {filteredTemplates.length === 0 ? (
                  <div className="empty-state">
                    <p>No templates match your filters.</p>
                  </div>
                ) : (
                  <div className="project-grid">
                    {filteredTemplates.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="project-card template-card"
                        onClick={() => onLoadTemplate(tpl)}
                      >
                        <div className="project-card__thumbnail template">
                          <div className="template-swatch">
                            <span className="category-tag">{tpl.category}</span>
                          </div>
                        </div>
                        <div className="project-card__info">
                          <span className="project-card__title">
                            {tpl.title}
                          </span>
                          <span className="project-card__meta desc">
                            {tpl.description}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
export default HomeDashboard;
