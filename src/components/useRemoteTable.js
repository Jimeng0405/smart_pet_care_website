// A paged list from an /admin route : filters , page , loading , reload.
// The backend answers { items , total , page , page_size }.

import { useCallback, useEffect, useRef, useState } from 'react';
import { App } from 'antd';
import { api } from '../api/client';

export default function useRemoteTable(path, initialFilters = {}, pageSize = 20) {
  const { message } = App.useApp();
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  // ignore answers of an older request that arrive late
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const result = await api.get(path, { ...filters, page, page_size: size });
      if (id === requestId.current) setData({ items: result.items, total: result.total });
    } catch (err) {
      if (id === requestId.current) message.error(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [path, filters, page, size, message]);

  useEffect(() => {
    load();
  }, [load]);

  // changing a filter goes back to page 1
  const setFilter = useCallback((key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }, []);

  // every row with the current filters , for the CSV export
  const fetchAll = useCallback(async () => {
    const result = await api.get(path, { ...filters, page: 1, page_size: 1000 });
    return result.items;
  }, [path, filters]);

  const tableProps = {
    rowKey: 'id',
    loading,
    dataSource: data.items,
    scroll: { x: 'max-content' },
    pagination: {
      current: page,
      pageSize: size,
      total: data.total,
      showSizeChanger: true,
      showTotal: (total) => `${total}`,
      onChange: (p, s) => {
        setPage(s !== size ? 1 : p);
        setSize(s);
      },
    },
  };

  return { filters, setFilter, setFilters, reload: load, fetchAll, tableProps, total: data.total };
}
