import api from './api'
import API from './apiEndpoints'

const unwrapList = (payload) => {
  if (Array.isArray(payload)) return { items: payload, pagination: {} }
  return {
    items: payload?.items ?? payload?.companies ?? [],
    pagination: payload?.pagination ?? {},
  }
}

const unwrapCompany = (payload) => {
  const company = payload?.company ?? payload
  if (!company || typeof company !== 'object') return company

  return {
    ...company,
    logoUrl: company.logoUrl ?? company.logo ?? null,
  }
}

const multipartConfig = {
  transformRequest: [
    (body, headers) => {
      if (body instanceof FormData) {
        delete headers['Content-Type']
      }
      return body
    },
  ],
}

const buildRequestBody = ({ logo, removeLogo, ...payload }, includeRemoveLogo = false) => {
  if (!logo && !(includeRemoveLogo && removeLogo)) {
    return { requestBody: payload, config: undefined }
  }

  const requestBody = new FormData()
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      requestBody.append(key, String(value))
    }
  })

  if (logo) requestBody.append('logo', logo)
  if (includeRemoveLogo && removeLogo) requestBody.append('removeLogo', 'true')

  return { requestBody, config: multipartConfig }
}

export const getCompaniesPage = async (params = {}) => {
  const { data } = await api.get(API.COMPANIES.LIST, {
    params: { page: 1, limit: 10, ...params },
  })
  return unwrapList(data.data)
}

export const getCompany = async (id) => {
  const { data } = await api.get(API.COMPANIES.DETAIL(id))
  return unwrapCompany(data.data)
}

export const createCompany = async (payload) => {
  const { requestBody, config } = buildRequestBody(payload)
  const { data } = await api.post(API.COMPANIES.CREATE, requestBody, config)
  return unwrapCompany(data.data)
}

export const updateCompany = async ({ id, ...payload }) => {
  const { requestBody, config } = buildRequestBody(payload, true)
  const { data } = await api.put(API.COMPANIES.UPDATE(id), requestBody, config)
  return unwrapCompany(data.data)
}

export const updateCompanyStatus = async ({ id, isActive }) => {
  const path = isActive
    ? API.COMPANIES.ACTIVATE(id)
    : API.COMPANIES.DEACTIVATE(id)
  const { data } = await api.patch(path)
  return unwrapCompany(data.data)
}
