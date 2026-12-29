import api from './api'
import API from './apiEndpoints'

export const getStockAlertThreshold = async () => {
  const { data } = await api.get(API.SETTINGS.STOCK_ALERT)
  return data.data.threshold
}

export const saveStockAlertThreshold = async (threshold) => {
  const { data } = await api.put(API.SETTINGS.STOCK_ALERT, { threshold })
  return data.data.threshold
}
