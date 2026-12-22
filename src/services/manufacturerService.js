import api from './api'
import API from './apiEndpoints'

export const getManufacturersPage = async (params = {}) => {
  const { data } = await api.get(API.MANUFACTURERS.LIST, {
    params: { page: 1, limit: 10, ...params },
  })
  return {
    items: data.data.manufacturers ?? data.data.items ?? [],
    pagination: data.data.pagination ?? {},
  }
}

export const getAllManufacturers = async () => {
  const { data } = await api.get(API.MANUFACTURERS.ALL)
  const payload = data.data
  return Array.isArray(payload)
    ? payload
    : payload?.manufacturers ?? payload?.items ?? []
}

export const createManufacturer = async (payload) => {
  const { data } = await api.post(API.MANUFACTURERS.CREATE, payload)
  return data.data.manufacturer ?? data.data
}

export const updateManufacturer = async ({ id, ...payload }) => {
  const { data } = await api.put(API.MANUFACTURERS.UPDATE(id), payload)
  return data.data.manufacturer ?? data.data
}

export const updateManufacturerStatus = async ({ id, isActive }) => {
  const path = isActive
    ? API.MANUFACTURERS.ACTIVATE(id)
    : API.MANUFACTURERS.DEACTIVATE(id)
  const { data } = await api.patch(path)
  return data.data.manufacturer ?? data.data
}
