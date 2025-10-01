'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

interface AccountabilityForm {
  id: string;
  formType: string;
  acknowledgment: string;
  signature: string | null;
  submittedAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    employeeId: string | null;
    department: string | null;
  };
  asset: {
    id: string;
    assetTag: string;
    name: string;
    category: string;
    brand: string | null;
    model: string | null;
    serialNumber: string | null;
  };
}

interface AccountabilityFormListProps {
  assetId?: string;
  userId?: string;
}

export default function AccountabilityFormList({
  assetId,
  userId,
}: AccountabilityFormListProps) {
  const { data: session } = useSession();
  const [forms, setForms] = useState<AccountabilityForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedForm, setSelectedForm] = useState<AccountabilityForm | null>(null);
  const [filterType, setFilterType] = useState<string>('all');

  useEffect(() => {
    fetchForms();
  }, [assetId, userId, filterType]);

  const fetchForms = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (assetId) params.append('assetId', assetId);
      if (userId) params.append('userId', userId);
      if (filterType !== 'all') params.append('formType', filterType);

      const response = await fetch(`/api/accountability-forms?${params.toString()}`);
      if (response.ok) {
        const result = await response.json();
        setForms(data.forms || []);
      }
    } catch (error) {
      console.error('Error fetching forms:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (formId: string) => {
    if (!confirm('Are you sure you want to delete this form?')) return;

    try {
      const response = await fetch(`/api/accountability-forms/${formId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setForms(forms.filter((f) => f.id !== formId));
        setSelectedForm(null);
      } else {
        const result = await response.json();
        alert(result.error || result.data?.error || 'Failed to delete form');
      }
    } catch (error) {
      console.error('Error deleting form:', error);
      alert('Failed to delete form');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-48">
        <div className="text-gray-400">Loading accountability forms...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-lg font-medium ${
            filterType === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          All Forms
        </button>
        <button
          onClick={() => setFilterType('assignment')}
          className={`px-4 py-2 rounded-lg font-medium ${
            filterType === 'assignment'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          Assignments
        </button>
        <button
          onClick={() => setFilterType('return')}
          className={`px-4 py-2 rounded-lg font-medium ${
            filterType === 'return'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          Returns
        </button>
      </div>

      {/* Forms List */}
      {forms.length === 0 ? (
        <div className="text-center py-12 bg-gray-800 rounded-lg border border-gray-700">
          <p className="text-gray-400">No accountability forms found</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {forms.map((form) => (
            <div
              key={form.id}
              className="bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-gray-600 cursor-pointer"
              onClick={() => setSelectedForm(form)}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        form.formType === 'assignment'
                          ? 'bg-green-900 text-green-200'
                          : 'bg-blue-900 text-blue-200'
                      }`}
                    >
                      {form.formType === 'assignment' ? 'Assignment' : 'Return'}
                    </span>
                    <span className="text-gray-400 text-sm">
                      {new Date(form.submittedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Asset</p>
                      <p className="text-white font-medium">
                        {form.asset.name} ({form.asset.assetTag})
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">User</p>
                      <p className="text-white font-medium">
                        {form.user.name || form.user.email}
                      </p>
                    </div>
                  </div>
                </div>
                {session?.user?.role === 'ADMIN' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(form.id);
                    }}
                    className="ml-4 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Detail Modal */}
      {selectedForm && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedForm(null)}
        >
          <div
            className="bg-gray-800 rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl font-bold text-white">
                Accountability Form Details
              </h2>
              <button
                onClick={() => setSelectedForm(null)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              {/* Form Type & Date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-400">Form Type</p>
                  <p className="text-white font-medium capitalize">{selectedForm.formType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Submitted At</p>
                  <p className="text-white font-medium">
                    {new Date(selectedForm.submittedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Asset Information */}
              <div>
                <p className="text-sm text-gray-400 mb-2">Asset Information</p>
                <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">Asset Tag</p>
                      <p className="text-white">{selectedForm.asset.assetTag}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Name</p>
                      <p className="text-white">{selectedForm.asset.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Category</p>
                      <p className="text-white">{selectedForm.asset.category}</p>
                    </div>
                    {selectedForm.asset.serialNumber && (
                      <div>
                        <p className="text-xs text-gray-500">Serial Number</p>
                        <p className="text-white">{selectedForm.asset.serialNumber}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* User Information */}
              <div>
                <p className="text-sm text-gray-400 mb-2">User Information</p>
                <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">Name</p>
                      <p className="text-white">{selectedForm.user.name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Email</p>
                      <p className="text-white">{selectedForm.user.email}</p>
                    </div>
                    {selectedForm.user.employeeId && (
                      <div>
                        <p className="text-xs text-gray-500">Employee ID</p>
                        <p className="text-white">{selectedForm.user.employeeId}</p>
                      </div>
                    )}
                    {selectedForm.user.department && (
                      <div>
                        <p className="text-xs text-gray-500">Department</p>
                        <p className="text-white">{selectedForm.user.department}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Acknowledgment */}
              <div>
                <p className="text-sm text-gray-400 mb-2">Acknowledgment Statement</p>
                <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                  <p className="text-white whitespace-pre-wrap">{selectedForm.acknowledgment}</p>
                </div>
              </div>

              {/* Signature */}
              {selectedForm.signature && (
                <div>
                  <p className="text-sm text-gray-400 mb-2">Digital Signature</p>
                  <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                    <img
                      src={selectedForm.signature}
                      alt="Digital Signature"
                      className="max-w-full h-auto"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
