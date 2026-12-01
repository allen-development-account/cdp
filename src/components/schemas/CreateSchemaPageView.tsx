import React, { useState, useMemo } from 'react';
import { useCDP } from '../../context/CDPContext';
import { PageBackButton } from '../common/PageBackButton';
import { SchemaDraftConfig } from '../../types/cdp';
import {
  STANDARD_FIELD_GROUPS,
  XDM_CLASSES,
  XdmClassDefinition
} from '../../data/fieldGroupsLibrary';
import {
  Layers,
  ArrowRight,
  Check,
  AlertCircle
} from 'lucide-react';

type FieldGroupPreset = 'recommended' | 'all' | 'minimal' | 'custom';

const DEFAULT_NAMES_BY_CLASS: Record<XdmClassDefinition['id'], { name: string; description: string }> = {
  Profile: {
    name: 'Customer Profile Schema',
    description: 'Canonical omnichannel individual profile model with deterministic identity stitching.'
  },
  ExperienceEvent: {
    name: 'Customer Experience Event Schema',
    description: 'Time-series behavioral touchpoints, page views, cart actions, and purchase events.'
  },
  B2BAccount: {
    name: 'B2B Account Profile Schema',
    description: 'Corporate firmographic entities, account hierarchies, and buying group attributes.'
  },
  Consent: {
    name: 'Customer Consent & Privacy Schema',
    description: 'Real-time GDPR/CCPA consent directives, channel opt-ins, and DULE governance flags.'
  },
  Lookup: {
    name: 'Reference Lookup Schema',
    description: 'Auxiliary reference dataset schema for product catalogs, stores, and lookup tables.'
  }
};

export const CreateSchemaPageView: React.FC = () => {
  const {
    setSchemaDraft,
    setEditingSchemaId,
    setActiveTab,
    canGoBack,
    goBack
  } = useCDP();

  const [selectedClassId, setSelectedClassId] = useState<XdmClassDefinition['id']>('Profile');
  const [schemaName, setSchemaName] = useState<string>(DEFAULT_NAMES_BY_CLASS.Profile.name);
  const [nameTouched, setNameTouched] = useState<boolean>(false);
  const [description, setDescription] = useState<string>(DEFAULT_NAMES_BY_CLASS.Profile.description);
  const [descTouched, setDescTouched] = useState<boolean>(false);

  const [primaryIdentityKey, setPrimaryIdentityKey] = useState<SchemaDraftConfig['primaryIdentityKey']>('email');
  const [fieldGroupPreset, setFieldGroupPreset] = useState<FieldGroupPreset>('recommended');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([
    'fg_demographic_details',
    'fg_personal_contact_details',
    'fg_identity_descriptors'
  ]);
  const [isProfileEnabled, setIsProfileEnabled] = useState<boolean>(true);
  const [tenantNamespace, setTenantNamespace] = useState<string>('_tenant');
  const [version, setVersion] = useState<string>('1.0.0');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedClass = useMemo(
    () => XDM_CLASSES.find(c => c.id === selectedClassId) || XDM_CLASSES[0],
    [selectedClassId]
  );

  const compatibleFieldGroups = useMemo(
    () => STANDARD_FIELD_GROUPS.filter(g => g.compatibleClasses.includes(selectedClassId)),
    [selectedClassId]
  );

  const getRecommendedGroupIds = (classId: XdmClassDefinition['id']) => {
    const compatible = STANDARD_FIELD_GROUPS.filter(g => g.compatibleClasses.includes(classId));
    if (classId === 'Profile') {
      return ['fg_demographic_details', 'fg_personal_contact_details', 'fg_identity_descriptors'];
    }
    return compatible.slice(0, 2).map(g => g.id);
  };

  const handleClassChange = (newClassId: XdmClassDefinition['id']) => {
    setSelectedClassId(newClassId);
    if (!nameTouched) {
      setSchemaName(DEFAULT_NAMES_BY_CLASS[newClassId].name);
    }
    if (!descTouched) {
      setDescription(DEFAULT_NAMES_BY_CLASS[newClassId].description);
    }

    const nextCompatible = STANDARD_FIELD_GROUPS.filter(g => g.compatibleClasses.includes(newClassId));
    if (fieldGroupPreset === 'all') {
      setSelectedGroupIds(nextCompatible.map(g => g.id));
    } else if (fieldGroupPreset === 'minimal') {
      setSelectedGroupIds([]);
    } else {
      setFieldGroupPreset('recommended');
      setSelectedGroupIds(getRecommendedGroupIds(newClassId));
    }
  };

  const handlePresetChange = (preset: FieldGroupPreset) => {
    setFieldGroupPreset(preset);
    if (preset === 'recommended') {
      setSelectedGroupIds(getRecommendedGroupIds(selectedClassId));
    } else if (preset === 'all') {
      setSelectedGroupIds(compatibleFieldGroups.map(g => g.id));
    } else if (preset === 'minimal') {
      setSelectedGroupIds([]);
    }
  };

  const handleToggleGroup = (groupId: string) => {
    setFieldGroupPreset('custom');
    setSelectedGroupIds(prev =>
      prev.includes(groupId) ? prev.filter(id => id !== groupId) : [...prev, groupId]
    );
  };

  const handleCancel = () => {
    if (canGoBack) {
      goBack();
    } else {
      setActiveTab('schemas');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!schemaName.trim()) {
      setFormError('Please enter a schema display name before continuing.');
      return;
    }

    setEditingSchemaId(null);
    setSchemaDraft({
      name: schemaName.trim(),
      description: description.trim() || selectedClass.description,
      category: selectedClassId,
      version: version.trim() || '1.0.0',
      tenantNamespace,
      isProfileEnabled,
      primaryIdentityKey,
      fieldGroupIds: selectedGroupIds
    });
    setActiveTab('schema_editor');
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F8F9FA] text-[#1E2229]">
      <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">
        {/* Top Blue Gradient Header */}
        <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white rounded-xl border border-[#0E4DA4] shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5 min-w-0">
            <PageBackButton fallbackTab="schemas" fallbackLabel="Schemas" className="shrink-0" />
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-white tracking-tight">
                Create a New Schema
              </h1>
              <p className="text-xs text-blue-100 mt-0.5">
                Configure your XDM blueprint details and continue to the Schema Editor.
              </p>
            </div>
          </div>
        </div>

        {/* Main Schema Setup Form Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-[#E1E5EA] shadow-2xs overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#1473E6] via-[#0F58B8] to-[#0A3D82] text-white px-6 py-3.5 border-b border-[#0E4DA4] flex items-center justify-between">
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              Schema Configuration
            </h2>
            <span className="text-xs text-blue-100">
              Required Inputs
            </span>
          </div>

          <div className="p-6 space-y-6">
            {formError && (
              <div className="p-3.5 rounded-lg bg-[#FFEBEB] border border-[#FFCCD0] text-xs font-medium text-[#D7373F] flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Section 1: Blueprint Identity & Class */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="schema-display-name" className="block text-xs font-semibold text-[#1E2229]">
                  Schema Display Name <span className="text-[#D7373F]">*</span>
                </label>
                <input
                  id="schema-display-name"
                  type="text"
                  required
                  value={schemaName}
                  onChange={(e) => {
                    setNameTouched(true);
                    setSchemaName(e.target.value);
                  }}
                  placeholder="e.g., Retail Customer Profile"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] placeholder-[#94A3B8] focus:outline-none focus:border-[#1473E6] focus:ring-2 focus:ring-[#1473E6]/15 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="schema-xdm-class" className="block text-xs font-semibold text-[#1E2229]">
                  XDM Base Class <span className="text-[#D7373F]">*</span>
                </label>
                <select
                  id="schema-xdm-class"
                  value={selectedClassId}
                  onChange={(e) => handleClassChange(e.target.value as XdmClassDefinition['id'])}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] focus:outline-none focus:border-[#1473E6] focus:ring-2 focus:ring-[#1473E6]/15 transition-colors cursor-pointer"
                >
                  {XDM_CLASSES.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.category})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#596780] leading-snug">
                  {selectedClass.description}
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="schema-primary-identity" className="block text-xs font-semibold text-[#1E2229]">
                  Primary Identity Key <span className="text-[#D7373F]">*</span>
                </label>
                <select
                  id="schema-primary-identity"
                  value={primaryIdentityKey}
                  onChange={(e) => setPrimaryIdentityKey(e.target.value as SchemaDraftConfig['primaryIdentityKey'])}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] focus:outline-none focus:border-[#1473E6] focus:ring-2 focus:ring-[#1473E6]/15 transition-colors cursor-pointer"
                >
                  <option value="email">Email Address (personalEmail.address · EMAIL)</option>
                  <option value="crmId">Customer Profile ID (profileId · CRMID)</option>
                  <option value="phone">Mobile Phone Number (mobilePhone.number · PHONE)</option>
                  <option value="cookie">First-Party Cookie ID (ecid · COOKIE)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="schema-field-preset" className="block text-xs font-semibold text-[#1E2229]">
                  Initial Field Groups Preset
                </label>
                <select
                  id="schema-field-preset"
                  value={fieldGroupPreset}
                  onChange={(e) => handlePresetChange(e.target.value as FieldGroupPreset)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] focus:outline-none focus:border-[#1473E6] focus:ring-2 focus:ring-[#1473E6]/15 transition-colors cursor-pointer"
                >
                  <option value="recommended">Recommended Starter Set</option>
                  <option value="all">All Compatible Field Groups</option>
                  <option value="minimal">Minimal (Primary Identity Only)</option>
                  <option value="custom">Custom Selection</option>
                </select>
              </div>
            </div>

            {/* Section 2: Compatible Field Groups Selector */}
            <div className="pt-4 border-t border-[#E8ECEF] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1E2229]">
                  Included Field Groups ({selectedGroupIds.length} selected)
                </span>
                <span className="text-[11px] text-[#596780]">
                  Filtered for {selectedClass.name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {compatibleFieldGroups.map((group) => {
                  const isChecked = selectedGroupIds.includes(group.id);
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => handleToggleGroup(group.id)}
                      className={`p-3.5 rounded-lg border text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-[#F5F9FF] border-[#1473E6] text-[#1E2229]'
                          : 'bg-[#F8FAFC] border-[#E1E5EA] hover:border-[#CBD2DA] text-[#596780]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1E2229] truncate">
                          {group.name}
                        </p>
                        <p className="text-[11px] text-[#596780] mt-0.5 tabular-nums">
                          {group.category} · {group.fields.length} attributes
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                          isChecked
                            ? 'bg-[#1473E6] border-[#1473E6] text-white'
                            : 'bg-white border-[#D0D7DE]'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 3: Profile Status, Namespace & Version */}
            <div className="pt-4 border-t border-[#E8ECEF] grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="schema-profile-status" className="block text-xs font-semibold text-[#1E2229]">
                  Profile Status
                </label>
                <select
                  id="schema-profile-status"
                  value={isProfileEnabled ? 'enabled' : 'draft'}
                  onChange={(e) => setIsProfileEnabled(e.target.value === 'enabled')}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] focus:outline-none focus:border-[#1473E6] cursor-pointer"
                >
                  <option value="enabled">Enabled for Profile</option>
                  <option value="draft">Draft (Schema Only)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="schema-namespace" className="block text-xs font-semibold text-[#1E2229]">
                  Tenant Namespace
                </label>
                <select
                  id="schema-namespace"
                  value={tenantNamespace}
                  onChange={(e) => setTenantNamespace(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] font-mono focus:outline-none focus:border-[#1473E6] cursor-pointer"
                >
                  <option value="_tenant">_tenant (Default)</option>
                  <option value="_retail">_retail</option>
                  <option value="_commerce">_commerce</option>
                  <option value="_enterprise">_enterprise</option>
                  <option value="_b2b">_b2b</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="schema-version" className="block text-xs font-semibold text-[#1E2229]">
                  Schema Version
                </label>
                <input
                  id="schema-version"
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="1.0.0"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] font-mono tabular-nums focus:outline-none focus:border-[#1473E6]"
                />
              </div>
            </div>

            {/* Section 4: Business Description */}
            <div className="space-y-1.5">
              <label htmlFor="schema-description" className="block text-xs font-semibold text-[#1E2229]">
                Description
              </label>
              <textarea
                id="schema-description"
                rows={2}
                value={description}
                onChange={(e) => {
                  setDescTouched(true);
                  setDescription(e.target.value);
                }}
                placeholder="Describe the customer traits or events governed by this schema..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D7DE] rounded-lg text-[#1E2229] placeholder-[#94A3B8] focus:outline-none focus:border-[#1473E6] focus:ring-2 focus:ring-[#1473E6]/15 resize-none"
              />
            </div>
          </div>

          {/* Footer Action Row */}
          <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E8ECEF] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 rounded-lg bg-white hover:bg-[#F2F4F7] text-[#1E2229] text-xs font-semibold border border-[#D0D7DE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-semibold inline-flex items-center space-x-2 shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Continue to Schema Editor</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
