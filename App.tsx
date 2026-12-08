import { useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { supabase } from './src/lib/supabase';

type Todo = {
  id: number | string;
  name: string;
};

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);

  useEffect(() => {
    const getTodos = async () => {
      try {
        const { data, error } = await supabase.from('todos').select();

        if (error) {
          console.error('Error fetching todos:', error.message);
          return;
        }

        if (Array.isArray(data)) {
          setTodos(data as Todo[]);
        }
      } catch (error: unknown) {
        if (error instanceof Error) {
          console.error('Error fetching todos:', error.message);
        } else {
          console.error('Error fetching todos:', error);
        }
      }
    };

    getTodos();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Todo List</Text>
      <FlatList
        data={todos}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <Text key={String(item.id)}>{item.name}</Text>}
      />
    </View>
  );
}