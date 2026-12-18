import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const [heroImgOk, setHeroImgOk] = useState(true);
  const [labImgOk, setLabImgOk] = useState(true);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            CampusFlow
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#overview" className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#workflow" className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#capabilities" className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <Link to="/login" className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Sign In
            </Link>
          </nav>

          <div className="shrink-0">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <span>Report an Issue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section id="overview" className="border-b border-slate-200 bg-slate-50">
          <div className="max-w-7xl mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-blue-700 mb-3">
                University Facilities & Operations Platform
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.1] max-w-xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Resolve campus infrastructure issues before they disrupt classes.
              </h1>
              <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                CampusFlow connects students, facility administrators, and maintenance engineers on a single SLA-tracked workflow—from classroom projectors and Wi-Fi dead zones to electrical and hostel repairs.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                >
                  Student Registration
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 sm:h-96 lg:h-full min-h-[320px] rounded-lg overflow-hidden border border-slate-200 bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900">
                {heroImgOk ? (
                  <img
                    src="/src/assets/images/hero_campus_quad_1797572215438.jpg"
                    alt="Modern university campus quad and engineering facilities"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgOk(false)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-white">
                    <Building2 className="w-12 h-12 text-blue-200 mb-3" />
                    <p className="font-display text-lg font-semibold">CampusFlow Facilities Operations</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Operational Strip */}
        <section id="capabilities" className="border-b border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">3 Roles</p>
              <p className="mt-1 text-sm text-slate-600">
                Dedicated Student, Administrator, and Maintenance Staff portals with JWT access control.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">10 Categories</p>
              <p className="mt-1 text-sm text-slate-600">
                Smart priority suggestion and category-specific SLA resolution targets out of the box.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">7-Day Check</p>
              <p className="mt-1 text-sm text-slate-600">
                Automatic duplicate detection warns students of matching open building issues before filing.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">100% Audited</p>
              <p className="mt-1 text-sm text-slate-600">
                Every status change, assignment, resolution proof, and student rating is logged with timestamps.
              </p>
            </div>
          </div>
        </section>

        {/* Editorial Workflow Section */}
        <section id="workflow" className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                {labImgOk ? (
                  <img
                    src="/src/assets/images/campus_smart_lab_1797572215362.jpg"
                    alt="University engineering computer laboratory"
                    referrerPolicy="no-referrer"
                    onError={() => setLabImgOk(false)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <Building2 className="w-10 h-10" />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Built for accountability from submission to verified repair.
                </h2>
                <p className="mt-3 text-base text-slate-600 leading-relaxed">
                  Replace scattered email threads and paper registers with structured ticket routing, live SLA countdowns, and real-time status notifications.
                </p>
              </div>

              <div className="space-y-6 border-t border-slate-200 pt-6">
                <div className="flex items-start gap-4">
                  <ShieldCheck className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">01. Smart Priority & Duplicate Detection</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Issues in Electrical or Water Supply automatically escalate priority based on severity while warning students if an identical problem was already logged in the same building.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Clock className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">02. SLA-Tracked Assignment & Execution</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Administrators assign tickets to specialized technicians, monitor overdue SLA flags, and track turnaround hours across departments.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <CheckCircle2 className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">03. Resolution Proof, Reopening & Feedback</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Staff attach repair remarks and photos upon completion. Students verify the fix, rate the service, or reopen unresolved tickets in one click.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span className="font-display font-semibold text-slate-900">CampusFlow</span>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-slate-900">Sign In</Link>
            <Link to="/register" className="hover:text-slate-900">Student Registration</Link>
          </div>
          <span>Smart Campus Issue & Complaint Management</span>
        </div>
      </footer>
    </div>
  );
};
