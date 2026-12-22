import api from './api'
import API from './apiEndpoints'

const unwrapList = (payload) => {
  if (Array.isArray(payload)) return { items: payload, pagination: {} }
  return {
    items: payload?.items ?? payload?.customers ?? [],
    pagination: payload?.pagination ?? {},
  }
}

export const getCustomersPage = async (params = {}) => {
  const { data } = await api.get(API.CUSTOMERS.LIST, {
    params: { page: 1, limit: 10, ...params },
  })
  return unwrapList(data.data)
}

export const getCustomer = async (id) => {
  const { data } = await api.get(API.CUSTOMERS.DETAIL(id))
  return data.data.customer ?? data.data
}

export const createCustomer = async (payload) => {
  const { data } = await api.post(API.CUSTOMERS.CREATE, payload)
  return data.data.customer ?? data.data
}

export const updateCustomer = async ({ id, ...payload }) => {
  const { data } = await api.put(API.CUSTOMERS.UPDATE(id), payload)
  return data.data.customer ?? data.data
}

export const updateCustomerStatus = async ({ id, isActive }) => {
  const path = isActive
    ? API.CUSTOMERS.ACTIVATE(id)
    : API.CUSTOMERS.DEACTIVATE(id)
  const { data } = await api.patch(path)
  return data.data.customer ?? data.data
}
